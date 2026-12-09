import "server-only";

import { adminDb, userRef } from "@/lib/firebase-admin";
import type {
  ChatAction,
  ChatMessage,
  ChatSource,
  NoteEdit,
} from "@/models/types";

// Chat writes made by /api/ai-chat while it answers. Like user-store.ts,
// these take a user id, so they live outside the "use server" module and can
// never be called from the browser. The route passes the session's user id.
//
// Messages are a subcollection, not an array on the chat: a Firestore
// document is capped at 1 MB, an array would be rewritten in full on every
// turn, and the sidebar would download every message just to list titles.

export const chatRef = (userId: string, chatId: string) => {
  // Ids are Firestore auto ids. Anything else (e.g. with a "/") is refused
  // rather than resolved to some other path.
  if (!/^[A-Za-z0-9]{1,40}$/.test(chatId)) throw new Error("Invalid id");
  return userRef(userId).collection("chats").doc(chatId);
};

const messagesOf = (userId: string, chatId: string) =>
  chatRef(userId, chatId).collection("messages");

/**
 * Makes sure the chat exists. Returns whether it was just created, and the
 * note it is about, if any: a new chat takes `noteId`, an existing one keeps
 * its own. An existing chat moves to the top of the history.
 */
export const openChat = async (
  userId: string,
  chatId: string,
  title: string,
  noteId?: string
): Promise<{ isNew: boolean; noteId?: string }> => {
  const ref = chatRef(userId, chatId);
  const now = new Date();
  return adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (snapshot.exists) {
      tx.update(ref, { updatedAt: now });
      return { isNew: false, noteId: snapshot.data()?.noteId };
    }
    // titlePending: the title is a stand-in until the model has named the
    // chat (the UI shows a placeholder meanwhile). See settleTitle.
    tx.create(ref, {
      title,
      titlePending: true,
      ...(noteId && { noteId }),
      userId,
      createdAt: now,
      updatedAt: now,
    });
    return { isNew: true, noteId };
  });
};

/** The most recent messages, oldest first. */
export const getMessages = async (
  userId: string,
  chatId: string,
  limit: number
) => {
  const snapshot = await messagesOf(userId, chatId)
    .orderBy("createdAt")
    .limitToLast(limit)
    .get();
  return snapshot.docs.map(
    (doc) => ({ id: doc.id, ...doc.data() }) as ChatMessage
  );
};

export const saveMessage = async (
  userId: string,
  chatId: string,
  message: {
    id: string;
    role: ChatMessage["role"];
    content: string;
    attachments?: ChatSource[];
    skill?: ChatMessage["skill"];
    sources?: ChatSource[];
    edits?: NoteEdit[];
    actions?: ChatAction[];
    /**
     * Where the message sorts in the chat, when that isn't the moment it
     * is saved: an answer belongs right after its question, however long
     * it took to write.
     */
    createdAt?: Date;
  }
) => {
  const { id, createdAt, ...data } = message;
  const now = new Date();
  // Firestore rejects undefined fields, so leave empty lists out.
  if (!data.attachments?.length) delete data.attachments;
  if (!data.sources?.length) delete data.sources;
  if (!data.edits?.length) delete data.edits;
  if (!data.actions?.length) delete data.actions;
  if (!data.skill) delete data.skill;

  const chat = chatRef(userId, chatId);
  await adminDb().runTransaction(async (tx) => {
    // The chat may have been deleted while the answer was being written;
    // don't leave a message behind without one.
    if (!(await tx.get(chat)).exists) return;
    tx.set(chat.collection("messages").doc(id), {
      ...data,
      createdAt: createdAt ?? now,
    });
    tx.update(chat, { updatedAt: now });
  });
};

/**
 * Ends the wait for a new chat's name. The generated title replaces the
 * provisional one, unless there is none (naming failed) or the user has
 * renamed the chat in the meantime.
 */
export const settleTitle = async (
  userId: string,
  chatId: string,
  provisional: string,
  generated: string | null
) => {
  const ref = chatRef(userId, chatId);
  await adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) return;
    const replace = generated && snapshot.data()?.title === provisional;
    tx.update(ref, {
      titlePending: false,
      ...(replace && { title: generated }),
    });
  });
};
