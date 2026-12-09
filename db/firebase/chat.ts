"use server";

import { requireUserId } from "@/lib/auth";
import { adminDb, userRef } from "@/lib/firebase-admin";
import { applyHunks } from "@/lib/ai-chat/note-edit";
import { createWorkspaceTools, WRITE_TOOLS } from "@/lib/ai-chat/tools";
import type { ChatAction, ChatMessage, Document } from "@/models/types";
import { chatRef } from "./chat-store";

// Chats are created, and their messages written, by /api/ai-chat as it
// answers (see chat-store.ts). These are the edits made from the sidebar.

export const renameChat = async (chatId: string, title: string) => {
  const userId = await requireUserId();
  const name = title.trim().slice(0, 200);
  if (!name) throw new Error("A chat needs a name.");
  await chatRef(userId, chatId).update({ title: name, titlePending: false });
};

/** Deletes a chat and its messages. */
export const deleteChat = async (chatId: string) => {
  const userId = await requireUserId();
  await adminDb().recursiveDelete(chatRef(userId, chatId));
};

/**
 * Accepts or rejects a note edit the assistant proposed in a chat message.
 * Accepting applies it to the note, in the same transaction that marks it
 * accepted. Returns how it ended:
 * - "changed": the lines it would replace are no longer in the note, so
 *   nothing was written and the proposal is still pending;
 * - "missing": the note has been deleted or is in the trash.
 */
export const resolveNoteEdit = async (
  chatId: string,
  messageId: string,
  editId: string,
  accept: boolean
): Promise<"accepted" | "rejected" | "changed" | "missing"> => {
  const userId = await requireUserId();
  if (!/^[A-Za-z0-9]{1,40}$/.test(messageId)) throw new Error("Invalid id");
  const messageRef = chatRef(userId, chatId).collection("messages").doc(messageId);

  return adminDb().runTransaction(async (tx) => {
    const message = (await tx.get(messageRef)).data() as
      | ChatMessage
      | undefined;
    const edit = message?.edits?.find((item) => item.id === editId);
    if (!message?.edits || !edit) throw new Error("Edit not found");
    // Already decided, e.g. in another tab.
    if (edit.status !== "pending") return edit.status;

    if (accept) {
      // The note's id comes from the stored proposal, not from the client.
      const noteRef = userRef(userId).collection("documents").doc(edit.noteId);
      const note = (await tx.get(noteRef)).data() as Document | undefined;
      if (!note || note.deletedAt) return "missing";
      const markdown = applyHunks(note.markdown || "", edit.hunks);
      if (markdown === null) return "changed";
      tx.update(noteRef, { markdown, updatedAt: new Date() });
    }

    const status = accept ? "accepted" : "rejected";
    tx.update(messageRef, {
      edits: message.edits.map((item) =>
        item.id === editId ? { ...item, status } : item
      ),
    });
    return status;
  });
};

/**
 * Accepts or rejects a change the assistant proposed in a chat message with
 * one of its tools other than edit_note (see ChatAction). Accepting runs the
 * tool, with the arguments stored in the proposal, never ones from the
 * browser. Returns how it ended; `error` is why an accepted proposal
 * couldn't be carried out (e.g. the note has been deleted since), in which
 * case it is still pending.
 */
export const resolveChatAction = async (
  chatId: string,
  messageId: string,
  actionId: string,
  accept: boolean
): Promise<{ status: ChatAction["status"]; resultId?: string; error?: string }> => {
  const userId = await requireUserId();
  if (!/^[A-Za-z0-9]{1,40}$/.test(messageId)) throw new Error("Invalid id");
  const messageRef = chatRef(userId, chatId).collection("messages").doc(messageId);

  /** Changes the stored proposal, and resolves with it as it was. */
  const change = (
    from: ChatAction["status"],
    changes: Partial<ChatAction>
  ) =>
    adminDb().runTransaction(async (tx) => {
      const message = (await tx.get(messageRef)).data() as
        | ChatMessage
        | undefined;
      const action = message?.actions?.find((item) => item.id === actionId);
      if (!message?.actions || !action) throw new Error("Proposal not found");
      if (action.status === from) {
        tx.update(messageRef, {
          actions: message.actions.map((item) =>
            item.id === actionId ? { ...item, ...changes } : item
          ),
        });
      }
      return action;
    });

  // Decided first, so accepting twice (two tabs) can't run the tool twice.
  const status = accept ? "accepted" : "rejected";
  const action = await change("pending", { status });
  // Already decided, e.g. in another tab.
  if (action.status !== "pending") {
    return { status: action.status, resultId: action.resultId };
  }
  if (!accept) return { status };

  let result: { error?: string; created?: boolean; id?: string };
  try {
    if (!WRITE_TOOLS.has(action.tool)) throw new Error("Not a change");
    result = (await createWorkspaceTools(userId).call(
      action.tool,
      JSON.parse(action.input)
    )) as typeof result;
  } catch (error) {
    console.error("Carrying out a proposal failed:", error);
    result = { error: "It couldn't be carried out." };
  }
  if (result.error) {
    await change("accepted", { status: "pending" });
    return { status: "pending", error: result.error };
  }
  const resultId = result.created ? result.id : undefined;
  if (resultId) await change("accepted", { resultId });
  return { status, resultId };
};
