"use client";

import { useLayoutEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  ArrowDown,
  CircleAlert,
  MessageCircle,
  MessageCirclePlus,
  RotateCcw,
} from "lucide-react";
import { ErrorPage } from "@/components/error-page";
import { Skeleton } from "@/components/ui/skeleton";
import {
  stopChat,
  useConversation,
  useSendChatMessage,
} from "@/hooks/use-ai-chat";
import { focusHomeComposer } from "@/hooks/use-composer-focus";
import { useChatById } from "@/hooks/use-live-data";
import { cn, isTitlePending } from "@/lib/utils";
import type { MessageSkill } from "@/lib/skills";
import type { ChatSource, NoteEdit } from "@/models/types";
import { PageTopbar } from "../../_components/page-topbar";
import { Composer } from "./composer";
import { AssistantMessage, UserMessage } from "./message";
import { useWorkspaceItems } from "./source-chip";

/** How close to the bottom still counts as "following the answer". */
const FOLLOW_DISTANCE = 80;

/** Stand-ins for a chat's messages while they load. */
const MessagesSkeleton = () => (
  <div className="flex flex-col gap-6">
    <Skeleton className="ml-auto h-10 w-1/2 rounded-[18px]" />
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-11/12 rounded" />
      <Skeleton className="h-4 w-4/5 rounded" />
      <Skeleton className="h-4 w-2/3 rounded" />
    </div>
  </div>
);

const noop = () => {};

/**
 * A chat's page before the page itself has arrived: the same frame, so
 * the chat appears to fill in rather than replace something else.
 */
export const ConversationLoading = () => (
  <div className="flex h-full w-full flex-col">
    <PageTopbar icon={<MessageCircle />} />
    <div className="min-h-0 flex-1">
      <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6 sm:px-6">
        <MessagesSkeleton />
      </div>
    </div>
    <div
      inert
      className="mx-auto w-full max-w-3xl px-4 pb-3 sm:px-6"
    >
      <Composer
        onSend={noop}
        placeholder="Ask a follow-up, or type @ to mention a note"
      />
      <p className="mt-2 text-center text-xs text-muted-foreground/80">
        NotePal AI can make mistakes. Check important facts in your notes.
      </p>
    </div>
  </div>
);

interface ConversationProps {
  chatId: string;
  /**
   * Where Home's message box was when this chat was started there. The
   * chat's own box slides down from that spot and the rest fades in, so
   * Home seems to turn into the chat.
   */
  composerFrom?: DOMRect | null;
  /**
   * The note the chat is about, when it is shown in that note's side panel.
   * A chat that was started there keeps its note when opened on its own.
   */
  noteId?: string;
  /** For a narrow panel: no top bar, and less space around the messages. */
  compact?: boolean;
  /**
   * What to show in place of the messages while the chat hasn't been
   * started, e.g. some prompts. `onSend` starts the chat with one.
   */
  empty?: ComponentType<{ onSend: (content: string) => void }>;
}

export const Conversation = ({
  chatId,
  composerFrom,
  noteId: panelNoteId,
  compact,
  empty: Empty,
}: ConversationProps) => {
  const { chat, isLoading: chatLoading } = useChatById(chatId);
  const { messages, isLoading, turn } = useConversation(chatId);
  const send = useSendChatMessage();
  const findItem = useWorkspaceItems();

  const noteId = panelNoteId ?? chat?.noteId;
  // Null when the note has been deleted since.
  const note = noteId ? findItem("document", noteId) : null;

  const isStreaming = turn?.status === "streaming";
  const last = messages[messages.length - 1];
  // A message with no answer: it failed, was stopped early, or the page
  // was closed before the answer was saved.
  const unanswered = !isStreaming && last?.role === "user" ? last : null;
  const failed = turn?.status === "error" ? turn : null;

  // Follow the answer as it grows, until the user scrolls up to read. Any
  // upward scroll lets go; scrolling back down to the end takes hold again.
  const scroller = useRef<HTMLDivElement>(null);
  const jumpButton = useRef<HTMLButtonElement>(null);
  const following = useRef(true);
  const lastTop = useRef(0);

  const distanceFromEnd = (element: HTMLDivElement) =>
    element.scrollHeight - element.scrollTop - element.clientHeight;

  // The "jump to latest" button is shown and hidden directly: it changes on
  // every scroll and as the answer grows, which needn't re-render the chat.
  const syncJumpButton = () => {
    const element = scroller.current;
    if (!element || !jumpButton.current) return;
    jumpButton.current.hidden =
      following.current || distanceFromEnd(element) < FOLLOW_DISTANCE;
  };

  const scrollToEnd = () => {
    const element = scroller.current;
    if (!element) return;
    following.current = true;
    element.scrollTop = element.scrollHeight;
    lastTop.current = element.scrollTop;
    syncJumpButton();
  };

  useLayoutEffect(() => {
    if (following.current) scrollToEnd();
    else syncJumpButton();
    // scrollToEnd and syncJumpButton only read refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, turn?.activity, failed, unanswered]);

  const onScroll = () => {
    const element = scroller.current;
    if (!element) return;
    const distance = distanceFromEnd(element);
    if (element.scrollTop < lastTop.current && distance > 8) {
      following.current = false;
    } else if (distance < FOLLOW_DISTANCE) {
      following.current = true;
    }
    lastTop.current = element.scrollTop;
    syncJumpButton();
  };

  // A wheel turn is known before its scroll event, which a new piece of the
  // answer could otherwise beat by snapping back to the end.
  const onWheel = (event: React.WheelEvent) => {
    if (event.deltaY < 0 && (scroller.current?.scrollTop ?? 0) > 0) {
      following.current = false;
    }
  };

  // Started on Home: the box travels from where it was there to the bottom.
  const composerBox = useRef<HTMLDivElement>(null);
  // Only the mount matters; later renders mustn't replay it.
  const [enteredFrom] = useState(composerFrom);
  useLayoutEffect(() => {
    const element = composerBox.current;
    if (
      !element ||
      !enteredFrom ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const box = element.getBoundingClientRect();
    const dx = enteredFrom.left - box.left;
    const dy = enteredFrom.top - box.top;
    const animation = element.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
      { duration: 260, easing: "cubic-bezier(0.2, 0, 0, 1)" }
    );
    return () => animation.cancel();
  }, [enteredFrom]);
  const fadeIn =
    !!enteredFrom &&
    "duration-300 animate-in fade-in motion-reduce:animate-none";

  const sendMessage = (
    content: string,
    attachments?: ChatSource[],
    skill?: MessageSkill,
    retryId?: string
  ) => {
    following.current = true;
    void send(chatId, {
      content,
      attachments,
      skill,
      retryId,
      focusNoteId: noteId,
    });
  };

  // The note changed before a proposed edit was accepted: ask for it again.
  const proposeAgain = (edit: NoteEdit) =>
    sendMessage(
      `@${edit.title} has changed since you proposed this edit: “${
        edit.summary || "an edit"
      }” Read the note again and propose the edit again.`,
      [{ type: "document", id: edit.noteId, title: edit.title }]
    );

  // Not this user's chat, or it has been deleted.
  if (!chat && !chatLoading && !turn && !Empty) return <ErrorPage />;

  const retry = failed?.user ?? unanswered;
  // A chat that hasn't been started has nothing to load.
  const notStarted = !chat && messages.length === 0;

  return (
    <div className="flex h-full w-full flex-col">
      {!compact && (
        <PageTopbar
          icon={<MessageCircle />}
          // undefined shows the top bar's own placeholder.
          title={isTitlePending(chat) ? undefined : chat?.title}
        >
          <Link
            href="/dashboard"
            onClick={focusHomeComposer}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/[0.055] hover:text-foreground"
          >
            <MessageCirclePlus className="h-4 w-4" />
            <span className="hidden sm:inline">New chat</span>
          </Link>
        </PageTopbar>
      )}

      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          onScroll={onScroll}
          onWheel={onWheel}
          className="h-full overflow-y-auto"
        >
          <div
            className={cn(
              "mx-auto flex w-full flex-col",
              compact
                ? "min-h-full gap-5 px-5 pb-6 pt-2"
                : "max-w-3xl gap-6 px-4 pb-10 pt-6 sm:px-6",
              fadeIn
            )}
          >
            {Empty && notStarted ? (
              <Empty onSend={(content) => sendMessage(content)} />
            ) : (
              isLoading && <MessagesSkeleton />
            )}
            {messages.map((message) =>
              message.role === "user" ? (
                <UserMessage
                  key={message.id}
                  message={message}
                />
              ) : (
                <AssistantMessage
                  key={message.id}
                  chatId={chatId}
                  message={message}
                  onProposeAgain={proposeAgain}
                  streaming={isStreaming && message.id === turn?.assistant.id}
                  activity={turn?.activity}
                />
              )
            )}
            {retry && (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border bg-sidebar px-3 py-2.5 text-sm"
              >
                <CircleAlert
                  className={
                    failed
                      ? "h-4 w-4 shrink-0 text-destructive"
                      : "h-4 w-4 shrink-0 text-muted-foreground"
                  }
                />
                <span className="min-w-0 flex-1 text-muted-foreground">
                  {failed
                    ? failed.error
                    : turn?.status === "stopped"
                      ? "You stopped this answer."
                      : "This message didn't get an answer."}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    sendMessage(
                      retry.content,
                      retry.attachments,
                      retry.skill,
                      retry.id
                    )
                  }
                  className="flex h-7 items-center gap-1.5 rounded-md border bg-background px-2.5 font-medium transition-colors hover:bg-accent"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            )}
          </div>
        </div>
        <button
          ref={jumpButton}
          hidden
          type="button"
          onClick={scrollToEnd}
          aria-label="Scroll to the latest message"
          className="absolute bottom-3 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-popover transition-colors hover:text-foreground [&[hidden]]:hidden"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
      </div>

      <div
        className={cn(
          "mx-auto w-full",
          compact ? "px-3 pb-3" : "max-w-3xl px-4 pb-3 sm:px-6"
        )}
      >
        <div ref={composerBox}>
          <Composer
            onSend={sendMessage}
            isStreaming={isStreaming}
            onStop={() => stopChat(chatId)}
            placeholder={
              compact
                ? "Ask about this note"
                : "Ask a follow-up, or type @ to mention a note"
            }
            // In a side panel the caret stays in the note.
            autoFocus={!compact}
            context={note ?? undefined}
          />
        </div>
        {!compact && (
          <p
            className={cn(
              "mt-2 text-center text-xs text-muted-foreground/80",
              fadeIn
            )}
          >
            NotePal AI can make mistakes. Check important facts in your notes.
          </p>
        )}
      </div>
    </div>
  );
};
