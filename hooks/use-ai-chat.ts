"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { UserSettings } from "@/lib/settings";
import { resolveChatAction, resolveNoteEdit } from "@/db/firebase/chat";
import {
  provisionalTitle,
  type AiChatEvent,
  type AiChatRequest,
} from "@/lib/ai-chat/protocol";
import { withCommand } from "@/lib/skills";
import type { Chat, ChatMessage, ChatSource } from "@/models/types";
import { useCurrentUser } from "./use-current-user";
import { pendingWrites, useChatMessages } from "./use-live-data";
import { newId } from "./use-mutations";

// The workspace chat's in-flight state. Saved messages come from Firestore
// (useChatMessages); this store holds the exchange that is being written
// right now: the message just sent and the answer as it streams in. It lives
// outside React so an answer keeps streaming while you move from the AI home
// page to the chat's own page, or go and look at a note.

/** The latest exchange in a chat, from sending it to the answer's end. */
export type ChatTurn = {
  user: ChatMessage;
  assistant: ChatMessage;
  status: "streaming" | "done" | "stopped" | "error";
  /** What the assistant is doing before it starts writing. */
  activity?: string;
  error?: string;
  /**
   * Messages of the exchanges before this one that Firestore didn't have
   * yet when it began, e.g. an answer that was stopped a moment earlier.
   * They stay on screen until their saved copies arrive.
   */
  earlier?: ChatMessage[];
};

const useTurns = create<{ turns: Record<string, ChatTurn> }>(() => ({
  turns: {},
}));

const controllers = new Map<string, AbortController>();

const editTurn = (chatId: string, edit: (turn: ChatTurn) => ChatTurn) =>
  useTurns.setState(({ turns }) =>
    turns[chatId] ? { turns: { ...turns, [chatId]: edit(turns[chatId]) } } : {}
  );

export const useChatTurn = (chatId: string): ChatTurn | undefined =>
  useTurns((state) => state.turns[chatId]);

/** Whether an answer is being written in a chat right now. */
export const useIsChatAnswering = (chatId: string) =>
  useTurns((state) => state.turns[chatId]?.status === "streaming");

/** Stops the answer being written in a chat. What's there so far is kept. */
export const stopChat = (chatId: string) => controllers.get(chatId)?.abort();

/** Reads a newline-delimited JSON response, one event at a time. */
async function readEvents(
  response: Response,
  onEvent: (event: AiChatEvent) => void
) {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim()) onEvent(JSON.parse(line) as AiChatEvent);
    }
    if (done) break;
  }
}

type SendInput = {
  content: string;
  attachments?: ChatSource[];
  /** The slash command the message is sent with (see lib/skills.ts). */
  skill?: ChatMessage["skill"];
  /** Id of a saved message that got no answer, to answer it again. */
  retryId?: string;
  /** The note whose side panel this is sent from (see AiChatRequest). */
  focusNoteId?: string;
};

/**
 * Sends a message to a chat and streams the answer into the store. A chat
 * that doesn't exist yet is created by the server; it shows up in the
 * sidebar right away, like other optimistic creates.
 */
export const useSendChatMessage = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return async (
    chatId: string,
    { content, attachments = [], skill, retryId, focusNoteId }: SendInput
  ) => {
    // One answer at a time per chat.
    if (!userId || controllers.has(chatId)) return;

    const now = new Date();
    const user: ChatMessage = {
      id: retryId ?? newId(),
      role: "user",
      content,
      createdAt: now,
      attachments,
      ...(skill && { skill }),
    };
    const assistant: ChatMessage = {
      id: newId(),
      role: "assistant",
      content: "",
      createdAt: now,
      sources: [],
    };
    const controller = new AbortController();
    controllers.set(chatId, controller);
    // The exchange before this one may not be saved yet (it was stopped
    // just now, or its answer only just ended). Keep it on screen. A failed
    // answer isn't saved at all, and a retry answers the same message again.
    const before = useTurns.getState().turns[chatId];
    const stored = queryClient.getQueryData<ChatMessage[]>(
      queryKeys.chatMessages(userId, chatId)
    );
    const earlier =
      before && !retryId
        ? [
            ...(before.earlier ?? []),
            before.user,
            ...(before.status !== "error" &&
            (before.assistant.content ||
              before.assistant.edits?.length ||
              before.assistant.actions?.length)
              ? [before.assistant]
              : []),
          ].filter((message) => !stored?.some((other) => other.id === message.id))
        : [];
    useTurns.setState(({ turns }) => ({
      turns: {
        ...turns,
        [chatId]: { user, assistant, status: "streaming", earlier },
      },
    }));

    const detailKey = queryKeys.chats.detail(userId, chatId);
    const allKey = queryKeys.chats.all(userId);
    const isNew = !queryClient.getQueryData<Chat | null>(detailKey);
    // Whether the server has the chat (so it mustn't be taken back out).
    let saved = !isNew;

    if (isNew) {
      const chat: Chat = {
        id: chatId,
        title: provisionalTitle(withCommand(skill, content)),
        titlePending: true,
        ...(focusNoteId && { noteId: focusNoteId }),
        userId,
        createdAt: now,
        updatedAt: now,
      };
      pendingWrites.creates.add(chatId);
      queryClient.setQueryData(detailKey, chat);
      queryClient.setQueryData<Chat[]>(allKey, (list) =>
        list ? [...list, chat] : list
      );
    } else {
      // Move it to the top of the history.
      const touch = (chat: Chat) =>
        chat.id === chatId ? { ...chat, updatedAt: now } : chat;
      queryClient.setQueryData<Chat | null>(detailKey, (chat) =>
        chat ? touch(chat) : chat
      );
      queryClient.setQueryData<Chat[]>(allKey, (list) => list?.map(touch));
    }

    try {
      const body: AiChatRequest = {
        chatId,
        messageId: user.id,
        assistantId: assistant.id,
        content,
        skillId: skill?.id,
        attachments: attachments.map(({ type, id }) => ({ type, id })),
        focusNoteId,
        editMode: queryClient.getQueryData<UserSettings>(
          queryKeys.settings(userId)
        )?.aiEditMode,
      };
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error ?? `Request failed (${response.status})`);
      }

      await readEvents(response, (event) => {
        if (event.type === "ready") {
          saved = true;
        } else if (event.type === "status") {
          editTurn(chatId, (turn) => ({ ...turn, activity: event.text }));
        } else if (event.type === "sources") {
          editTurn(chatId, (turn) => ({
            ...turn,
            assistant: { ...turn.assistant, sources: event.sources },
          }));
        } else if (event.type === "edits") {
          editTurn(chatId, (turn) => ({
            ...turn,
            assistant: { ...turn.assistant, edits: event.edits },
          }));
        } else if (event.type === "actions") {
          editTurn(chatId, (turn) => ({
            ...turn,
            assistant: { ...turn.assistant, actions: event.actions },
          }));
        } else if (event.type === "text") {
          editTurn(chatId, (turn) => ({
            ...turn,
            activity: undefined,
            assistant: {
              ...turn.assistant,
              content: turn.assistant.content + event.delta,
            },
          }));
        } else if (event.type === "error") {
          throw new Error(event.message);
        }
      });
      editTurn(chatId, (turn) => ({ ...turn, status: "done" }));
    } catch (error) {
      if (controller.signal.aborted) {
        editTurn(chatId, (turn) => ({ ...turn, status: "stopped" }));
      } else {
        console.error("AI chat failed:", error);
        editTurn(chatId, (turn) => ({
          ...turn,
          // A failed answer isn't saved, and neither are its proposals.
          // Changes that were already made are, and stay on screen.
          assistant: {
            ...turn.assistant,
            edits: turn.assistant.edits?.filter((edit) => edit.auto),
            actions: turn.assistant.actions?.filter((action) => action.auto),
          },
          status: "error",
          error:
            error instanceof Error && error.message
              ? error.message
              : "Something went wrong.",
        }));
      }
      if (!saved) {
        // The chat was never created: take it back out of the sidebar. The
        // message stays on screen, where it can be retried.
        queryClient.setQueryData(detailKey, null);
        queryClient.setQueryData<Chat[]>(allKey, (list) =>
          list?.filter((chat) => chat.id !== chatId)
        );
      }
    } finally {
      controllers.delete(chatId);
      pendingWrites.creates.delete(chatId);
    }
  };
};

/**
 * Accepts or rejects a note edit proposed in a chat (see resolveNoteEdit).
 * The card changes as soon as the server answers; the note itself updates
 * through its own listener.
 */
export const useResolveNoteEdit = (chatId: string) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return async (messageId: string, editId: string, accept: boolean) => {
    const result = await resolveNoteEdit(chatId, messageId, editId, accept);
    if (result === "accepted" || result === "rejected") {
      const settle = (message: ChatMessage): ChatMessage =>
        message.id === messageId
          ? {
              ...message,
              edits: message.edits?.map((edit) =>
                edit.id === editId ? { ...edit, status: result } : edit
              ),
            }
          : message;
      queryClient.setQueryData<ChatMessage[]>(
        queryKeys.chatMessages(userId, chatId),
        (list) => list?.map(settle)
      );
      // The local copy, in case Firestore's hasn't arrived yet.
      editTurn(chatId, (turn) => ({ ...turn, assistant: settle(turn.assistant) }));
    }
    return result;
  };
};

/**
 * Accepts or rejects another kind of change proposed in a chat (see
 * resolveChatAction). Like useResolveNoteEdit, the card changes as soon as
 * the server answers.
 */
export const useResolveChatAction = (chatId: string) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return async (messageId: string, actionId: string, accept: boolean) => {
    const result = await resolveChatAction(chatId, messageId, actionId, accept);
    const settle = (message: ChatMessage): ChatMessage =>
      message.id === messageId
        ? {
            ...message,
            actions: message.actions?.map((action) =>
              action.id === actionId
                ? {
                    ...action,
                    status: result.status,
                    ...(result.resultId && { resultId: result.resultId }),
                  }
                : action
            ),
          }
        : message;
    queryClient.setQueryData<ChatMessage[]>(
      queryKeys.chatMessages(userId, chatId),
      (list) => list?.map(settle)
    );
    // The local copy, in case Firestore's hasn't arrived yet.
    editTurn(chatId, (turn) => ({ ...turn, assistant: settle(turn.assistant) }));
    return result;
  };
};

/**
 * A chat's messages as they should be shown: the saved ones, plus the
 * exchange in progress until Firestore has it too.
 */
export const useConversation = (chatId: string) => {
  const saved = useChatMessages(chatId);
  const turn = useChatTurn(chatId);

  const messages = useMemo(() => {
    let list = [...(saved ?? [])];
    if (!turn) return list;

    const unsaved = (turn.earlier ?? []).filter(
      (message) => !list.some((other) => other.id === message.id)
    );
    if (unsaved.length > 0) {
      // They go before this exchange, whose own messages may be saved by now.
      const own = (message: ChatMessage) =>
        message.id === turn.user.id || message.id === turn.assistant.id;
      list = [
        ...list.filter((message) => !own(message)),
        ...unsaved,
        ...list.filter(own),
      ];
    }
    if (!list.some((message) => message.id === turn.user.id)) {
      list.push(turn.user);
    }
    const index = list.findIndex((m) => m.id === turn.assistant.id);
    if (index !== -1) {
      // While it streams, the local copy is ahead of the saved one.
      if (turn.status === "streaming") list[index] = turn.assistant;
    } else if (
      turn.status === "streaming" ||
      turn.assistant.content ||
      turn.assistant.edits?.length ||
      turn.assistant.actions?.length
    ) {
      list.push(turn.assistant);
    }
    return list;
  }, [saved, turn]);

  return { messages, isLoading: saved === undefined && !turn, turn };
};
