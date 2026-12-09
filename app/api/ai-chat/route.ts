import { after } from "next/server";
import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { startAi, type AiAccess } from "@/lib/ai/access";
import { aiErrorMessage } from "@/lib/ai/calls";
import { newDocId } from "@/lib/firebase-admin";
import {
  getMessages,
  openChat,
  saveMessage,
  settleTitle,
} from "@/db/firebase/chat-store";
import { createWorkspaceTools, WRITE_TOOLS } from "@/lib/ai-chat/tools";
import {
  attachedItem,
  openNotePrompt,
  runAgent,
  systemPrompt,
} from "@/lib/ai-chat/agent";
import { findSkill } from "@/db/firebase/skill-store";
import {
  MAX_ATTACHMENTS,
  MAX_MESSAGE_CHARS,
  provisionalTitle,
  type AiChatEvent,
  type AiChatRequest,
} from "@/lib/ai-chat/protocol";
import { skillInstructions, withCommand } from "@/lib/skills";
import { getUserSettings, languageInstruction } from "@/lib/user-settings";
import type { ChatSourceType } from "@/models/types";

// The workspace chat: runs the NotePal AI agent (lib/ai-chat/agent.ts), whose
// tools search and read the signed-in user's notes, saves both sides of the
// conversation, and streams the answer as newline-delimited JSON events.

export const maxDuration = 60;

/**
 * How long the model gets to answer. Past `maxDuration` the function is
 * simply stopped, with the answer unsaved, so the model is stopped a little
 * before that, leaving time to save what it wrote.
 */
const TIME_LIMIT_MS = 48_000;

/** Added to an answer that was stopped at the time limit. */
const TIME_UP =
  "\n\n*This answer reached the time limit for one message. Ask me to continue and I'll pick up where it stopped.*";

const HISTORY_MESSAGES = 30;

// Plain handler + auth() inside. The auth(handler) wrapper does not work
// with the lazy Auth.js config (it returns a Promise, not a handler).
export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: AiChatRequest;
  let content: string;
  let attachments: { type: ChatSourceType; id: string }[];
  let focusNoteId: string | undefined;
  let skillId: string | undefined;
  try {
    body = (await req.json()) as AiChatRequest;
    if (body.focusNoteId !== undefined) {
      // (Notes made on the server can have ids of other lengths.)
      if (
        typeof body.focusNoteId !== "string" ||
        !/^[A-Za-z0-9]{1,40}$/.test(body.focusNoteId)
      ) {
        throw new Error("Invalid id");
      }
      focusNoteId = body.focusNoteId;
    }
    // Client-generated ids, checked to be shaped like Firestore's own.
    for (const id of [body.chatId, body.messageId, body.assistantId]) {
      if (typeof id !== "string") throw new Error("Missing id");
      newDocId(id);
    }
    if (body.skillId !== undefined) {
      if (typeof body.skillId !== "string") throw new Error("Invalid skill");
      skillId = body.skillId;
    }
    content = typeof body.content === "string" ? body.content.trim() : "";
    // A slash command can be sent with nothing after it.
    if ((!content && !skillId) || content.length > MAX_MESSAGE_CHARS) {
      throw new Error("Invalid message");
    }
    attachments = (Array.isArray(body.attachments) ? body.attachments : [])
      .filter(
        (item) =>
          typeof item?.id === "string" &&
          ["document", "flashcards", "quiz"].includes(item.type)
      )
      .slice(0, MAX_ATTACHMENTS)
      .map(({ type, id }) => ({ type, id }));
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const { chatId, messageId, assistantId } = body;

  // The skill's instructions are loaded here by id, never taken from the
  // browser.
  const skill = skillId ? await findSkill(userId, skillId) : null;
  if (skillId && !skill) {
    return Response.json(
      { error: "This skill no longer exists." },
      { status: 400 }
    );
  }
  /** The message as text, for the chat's title: "/name what was typed". */
  const titleText = withCommand(skill ?? undefined, content);

  // A note's side panel has its own daily allowance ("Chat with a note").
  const limited = await rateLimit(
    focusNoteId ? "chat" : "assistant",
    req.headers
  );
  if (limited) return limited;

  // Refused when the account has reached its daily AI usage limit. What
  // the message uses is recorded as the answer is written (lib/ai/access.ts).
  const ai = await startAi(userId);
  if (ai instanceof Response) return ai;

  // Stops the model when the browser disconnects or presses stop. What was
  // written until then is saved and counted below. (On Vercel a function
  // only hears about a disconnect with `supportsCancellation`, which
  // vercel.json sets for this route. Without it the model would write the
  // whole answer after "stop", and it would be saved only then.)
  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    abort.abort();
  }, TIME_LIMIT_MS);
  // The answer sorts right after its question, even when it is saved late
  // (after a message the user sent in the meantime).
  const startedAt = new Date();

  const encoder = new TextEncoder();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start: (c) => {
      controller = c;
    },
    cancel: () => abort.abort(),
  });
  const send = (event: AiChatEvent) => {
    try {
      controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
    } catch {
      // The reader has gone away; keep going so the answer is still saved.
    }
  };

  // Whether the tools that change something do it at once or only propose
  // it: the user's saved choice, read here so the browser can't have a
  // change made that the account is set to be asked about.
  const asks =
    (await getUserSettings(userId)).aiEditMode !== "auto" ||
    body.editMode === "ask";
  const tools = createWorkspaceTools(userId, { mode: asks ? "ask" : "auto" });
  let answer = "";
  let failed = false;
  let naming: Promise<unknown> | null = null;

  const respond = async () => {
    const title = provisionalTitle(titleText);
    const { isNew: isNewChat, noteId } = await openChat(
      userId,
      chatId,
      title,
      focusNoteId
    );

    // On a retry the message is already there: answer it again, with only
    // what came before it as history.
    const saved = await getMessages(userId, chatId, HISTORY_MESSAGES);
    const existing = saved.findIndex((message) => message.id === messageId);
    const history = existing === -1 ? saved : saved.slice(0, existing);

    const attached = await tools.readAttached(attachments);
    if (existing === -1) {
      await saveMessage(userId, chatId, {
        id: messageId,
        role: "user",
        content,
        attachments: attached.map(({ type, id, title }) => ({ type, id, title })),
        ...(skill && { skill: { id: skill.id, name: skill.name } }),
        createdAt: startedAt,
      });
    }
    // The note the chat is about is read again for every answer, so the
    // model always has it as it is now. (Null once the note is deleted.)
    const openNote = noteId
      ? (attached.find((item) => item.type === "document" && item.id === noteId) ??
        (await tools.readAttached([{ type: "document", id: noteId }]))[0])
      : undefined;
    const instructions =
      systemPrompt(session.user?.name, asks) +
      (openNote ? openNotePrompt(openNote) : "") +
      // The user's "Answer language" setting, if they chose one.
      (await languageInstruction(userId));

    send({ type: "ready" });
    if (attached.length || openNote) {
      send({ type: "sources", sources: tools.sources() });
    }

    // Name the chat while the answer is being written.
    // Not tied to "stop": a stopped chat still deserves a name.
    naming = isNewChat
      ? generateTitle(ai, titleText)
          .catch((error) => {
            console.error("Chat title failed:", error);
            return null;
          })
          // Also when it failed, so the chat stops showing as unnamed.
          .then((generated) => settleTitle(userId, chatId, title, generated))
          .catch((error) => console.error("Saving the title failed:", error))
      : null;

    await runAgent({
      ai,
      tools,
      instructions,
      signal: abort.signal,
      history,
      // The skill applies to this turn only, so it goes with the message
      // rather than into the system prompt.
      turnInstructions: skill ? skillInstructions(skill, content) : undefined,
      message: [
        ...(openNote && !attached.includes(openNote)
          ? [attachedItem(openNote)]
          : []),
        ...attached.map(attachedItem),
        titleText,
      ].join("\n\n"),
      onText: (delta) => {
        answer += delta;
        send({ type: "text", delta });
      },
      onToolStart: (name, args) =>
        send({ type: "status", text: tools.describe(name, args) }),
      onToolEnd: (name) => {
        send({ type: "sources", sources: tools.sources() });
        if (name === "edit_note") {
          send({ type: "edits", edits: tools.edits() });
        } else if (WRITE_TOOLS.has(name)) {
          send({ type: "actions", actions: tools.actions() });
        }
      },
    });
  };

  const work = respond()
    .catch((error) => {
      if (abort.signal.aborted) return;
      console.error("AI chat error:", error);
      send({
        type: "error",
        message:
          aiErrorMessage(error) ??
          "Something went wrong while answering. Please try again.",
      });
      // A failed answer isn't saved; the user's message can be retried.
      answer = "";
      failed = true;
      return ai.refund();
    })
    .then(async () => {
      // (A stopped model call ends quietly or throws, depending on where it
      // was, so this is said here and not where the error is caught.)
      if (timedOut && !failed) {
        answer += TIME_UP;
        send({ type: "text", delta: TIME_UP });
      }
      // Also runs after "stop", so the part already written is kept.
      // A failed answer's proposals go with it; the retry makes its own.
      // Changes that were made stay, so the chat shows what changed.
      const edits = tools.edits().filter((edit) => !failed || edit.auto);
      const actions = tools
        .actions()
        .filter((action) => !failed || action.auto);
      if (answer.trim() || edits.length || actions.length) {
        await saveMessage(userId, chatId, {
          id: assistantId,
          role: "assistant",
          content: answer.trim(),
          sources: tools.sources(),
          edits,
          actions,
          createdAt: new Date(startedAt.getTime() + 1),
        });
      }
      await naming;
    })
    .catch((error) => console.error("Saving the answer failed:", error))
    // Records what isn't recorded yet. Also after "stop", for the part that
    // was written. (Nothing is left to record for an answer that failed
    // and was refunded.)
    .then(() => ai.settle())
    .finally(() => {
      clearTimeout(timer);
      try {
        controller.close();
      } catch {}
    });

  // Keep the function alive until the answer is saved, even if the browser
  // has already disconnected.
  after(() => work);

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

/** A short name for a chat, from its first message. */
async function generateTitle(ai: AiAccess, message: string) {
  const reply = await ai.text([
      {
        role: "system",
        content:
          "Write a title of 2 to 5 words for a chat that starts with the user's message. Use sentence case and the message's language. Reply with the title only: no quotes, no full stop.",
      },
      { role: "user", content: message.slice(0, 1_000) },
  ]);
  const title = reply
    .trim()
    .replace(/^["'“]+|["'”.]+$/g, "");
  return title ? title.slice(0, 80) : null;
}
