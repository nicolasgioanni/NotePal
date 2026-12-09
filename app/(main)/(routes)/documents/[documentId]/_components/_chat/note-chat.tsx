"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  MessageCircle,
  MessageCirclePlus,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAllChats } from "@/hooks/use-live-data";
import { newId } from "@/hooks/use-mutations";
import { isTitlePending, toMillis } from "@/lib/utils";
import { AiMark } from "../../../../ai/_components/ai-mark";
import { Conversation } from "../../../../ai/_components/conversation";

// The chat beside a note: NotePal AI (the same messages, tools and saved
// history as /ai) with the open note given to every answer. Chats started
// here are saved with the note's id, and the panel lists only those.

const dayFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

/** "3:42 PM" for today, "Dec 2" for anything older. */
const when = (millis: number) =>
  millis >= new Date().setHours(0, 0, 0, 0)
    ? timeFormat.format(millis)
    : dayFormat.format(millis);

const iconButton =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.07] hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

/** What a chat that hasn't been started shows above the box. */
const NotStarted = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
    <AiMark className="h-11 w-11" />
    <div className="px-2">
      <p className="text-sm font-medium">Ask about this note</p>
      <p className="mt-1 text-xs text-muted-foreground">
        NotePal AI reads this note for every answer and can search your other
        notes.
      </p>
    </div>
  </div>
);

interface NoteChatProps {
  /** Put at the end of the header row, e.g. the button that closes the panel. */
  trailing?: ReactNode;
}

export function NoteChat({ trailing }: NoteChatProps) {
  const noteId = useParams<{ documentId: string }>().documentId;
  const { chats, isLoading } = useAllChats();
  const noteChats = chats
    .filter((chat) => chat.noteId === noteId)
    .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));

  // The id a new chat will be saved under once its first message is sent.
  const [draftId, setDraftId] = useState(newId);
  // The chat picked from the list, or the new one asked for. Until then the
  // panel shows the note's latest chat.
  const [selected, setSelected] = useState<string | null>(null);

  const isSaved = (id: string) => noteChats.some((chat) => chat.id === id);
  const chatId =
    selected && (selected === draftId || isSaved(selected))
      ? selected
      : (noteChats[0]?.id ?? draftId);
  const chat = noteChats.find((candidate) => candidate.id === chatId);

  const startNew = () => {
    const id = newId();
    setDraftId(id);
    setSelected(id);
  };

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1 px-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Chats about this note"
              className="-ml-1 flex h-7 min-w-0 items-center gap-1 rounded-md px-1.5 text-sm font-medium transition-colors hover:bg-foreground/[0.07] data-[state=open]:bg-foreground/[0.07]"
            >
              <span className="truncate">
                {chat && !isTitlePending(chat) ? chat.title : "New chat"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="max-h-80 w-72 overflow-y-auto"
          >
            <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
              Chats about this note
            </DropdownMenuLabel>
            {noteChats.length === 0 && (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                No chats yet
              </p>
            )}
            {noteChats.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => setSelected(item.id!)}
                className="cursor-pointer gap-2"
              >
                {item.id === chatId ? (
                  <Check className="h-4 w-4 shrink-0 text-brand" />
                ) : (
                  <MessageCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span className="truncate">
                  {isTitlePending(item) ? "New chat" : item.title}
                </span>
                <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">
                  {when(toMillis(item.updatedAt))}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {chat && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href={`/ai/${chat.id}`}
                  aria-label="Open in NotePal AI"
                  className={iconButton}
                >
                  <ArrowUpRight className="h-[18px] w-[18px]" />
                </Link>
              </TooltipTrigger>
              <TooltipContent>
                <p>Open in NotePal AI</p>
              </TooltipContent>
            </Tooltip>
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="New chat"
                // Already on one that hasn't been started.
                disabled={!chat}
                onClick={startNew}
                className={iconButton}
              >
                <MessageCirclePlus className="h-[18px] w-[18px]" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              <p>New chat</p>
            </TooltipContent>
          </Tooltip>
          {trailing}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {/* Wait for the list, so the latest chat isn't preceded by an empty one. */}
        {(!isLoading || selected) && (
          // Keyed, so each chat starts with a fresh box and scroll.
          <Conversation
            key={chatId}
            chatId={chatId}
            noteId={noteId}
            compact
            empty={NotStarted}
          />
        )}
      </div>
    </div>
  );
}
