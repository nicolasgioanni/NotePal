"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Copy,
  File,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { plainAnswer } from "@/lib/ai-chat/protocol";
import { cn } from "@/lib/utils";
import type { ChatMessage, ChatSource, NoteEdit } from "@/models/types";
import { ActionCard } from "./action-card";
import { Markdown } from "./markdown";
import { NoteEditCard } from "./note-edit-card";
import {
  MissingSourceChip,
  SourceChip,
  useWorkspaceItems,
} from "./source-chip";

/**
 * The user's text with each "@Title" of an attached item drawn as its chip,
 * the way it looked in the message box.
 */
const withChips = (content: string, attachments: ChatSource[]) => {
  let parts: (string | ChatSource)[] = [content];
  // Longer titles first, so "@Cell" can't claim part of "@Cell Structure".
  for (const item of [...attachments].sort(
    (a, b) => b.title.length - a.title.length
  )) {
    parts = parts.flatMap((part) =>
      typeof part === "string"
        ? part
            .split(`@${item.title}`)
            .flatMap((text, index) => (index === 0 ? [text] : [item, text]))
        : [part]
    );
  }
  return parts;
};

/** The user's side: a bubble on the right, with attached items as chips. */
export const UserMessage = ({ message }: { message: ChatMessage }) => {
  const attachments = message.attachments ?? [];
  const parts = withChips(message.content, attachments);
  // Anything attached without being named in the text goes above the bubble.
  const unnamed = attachments.filter((item) => !parts.includes(item));

  return (
    <div className="flex flex-col items-end gap-1.5">
      {unnamed.length > 0 && (
        <div className="flex max-w-[85%] flex-wrap justify-end gap-1.5">
          {unnamed.map((item) => (
            <SourceChip
              key={`${item.type}/${item.id}`}
              source={item}
            />
          ))}
        </div>
      )}
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-[18px] bg-muted px-4 py-2 text-[15px] leading-relaxed">
        {message.skill && (
          // The slash command the message was sent with.
          <span className="mr-1.5 inline-flex items-center rounded-md bg-background px-1.5 align-middle text-[13px] font-medium leading-[22px] text-brand">
            /{message.skill.name}
          </span>
        )}
        {parts.map((part, index) =>
          typeof part === "string" ? (
            part
          ) : (
            <SourceChip
              key={index}
              source={part}
            />
          )
        )}
      </div>
    </div>
  );
};

interface AssistantMessageProps {
  chatId: string;
  message: ChatMessage;
  /** Asks for a proposed edit again, for a note that has changed since. */
  onProposeAgain: (edit: NoteEdit) => void;
  /** The answer is still being written. */
  streaming?: boolean;
  /** What the assistant is doing before the first words arrive. */
  activity?: string;
}

/** An answer: what was read, the text, then copy and follow-up actions. */
export const AssistantMessage = ({
  chatId,
  message,
  onProposeAgain,
  streaming,
  activity,
}: AssistantMessageProps) => {
  const findItem = useWorkspaceItems();
  const sources = message.sources ?? [];
  // Follow-ups only make sense for notes that still exist.
  const notes = sources
    .filter((source) => source.type === "document")
    .map((source) => findItem(source.type, source.id))
    .filter((note) => note !== null);

  return (
    <div className="group/message flex flex-col gap-2">
      {sources.length > 0 && <Sources sources={sources} />}
      {streaming && !message.content ? (
        <p className="ai-working text-[15px]">{activity ?? "Thinking"}</p>
      ) : (
        <Markdown
          content={message.content}
          streaming={streaming}
        />
      )}
      {message.edits?.map((edit) => (
        <NoteEditCard
          key={edit.id}
          chatId={chatId}
          messageId={message.id}
          edit={edit}
          disabled={streaming}
          onProposeAgain={onProposeAgain}
        />
      ))}
      {message.actions?.map((action) => (
        <ActionCard
          key={action.id}
          chatId={chatId}
          messageId={message.id}
          action={action}
          disabled={streaming}
        />
      ))}
      {!streaming && (
        <div className="-ml-1.5 flex flex-wrap items-center gap-1">
          <CopyButton text={plainAnswer(message.content)} />
          {notes.length > 0 && (
            <>
              <FollowUp
                icon={Zap}
                label="Make flashcards"
                path="/flashcards/create"
                notes={notes}
              />
              <FollowUp
                icon={WandSparkles}
                label="Make a quiz"
                path="/quiz/create"
                notes={notes}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
};

const actionButton =
  "flex h-7 items-center gap-1.5 rounded-md px-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.055] hover:text-foreground data-[state=open]:bg-foreground/[0.055]";

/** "Read 3 notes", which opens into the notes themselves. */
const Sources = ({ sources }: { sources: ChatSource[] }) => {
  const [open, setOpen] = useState(false);
  const findItem = useWorkspaceItems();

  const onlyNotes = sources.every((source) => source.type === "document");
  const noun = onlyNotes ? "note" : "source";
  const label = `Read ${sources.length} ${noun}${sources.length === 1 ? "" : "s"}`;

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="-ml-1 flex w-fit items-center gap-1 rounded-md px-1 py-0.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.055] hover:text-foreground"
      >
        <ChevronRight
          className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")}
        />
        {label}
      </button>
      {open && (
        <div className="flex flex-wrap gap-1.5 pl-3.5">
          {sources.map((source) => {
            const item = findItem(source.type, source.id);
            return item ? (
              <SourceChip
                key={`${source.type}/${source.id}`}
                source={item}
              />
            ) : (
              <MissingSourceChip
                key={`${source.type}/${source.id}`}
                source={source}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be refused; there's nothing useful to add.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy answer"
      className={actionButton}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
};

/**
 * Opens one of the existing create pages with a note the answer drew on
 * already selected. With several notes, asks which one.
 */
const FollowUp = ({
  icon: Icon,
  label,
  path,
  notes,
}: {
  icon: LucideIcon;
  label: string;
  path: string;
  notes: ChatSource[];
}) => {
  const href = (note: ChatSource) => `${path}?note=${note.id}`;

  if (notes.length === 1) {
    return (
      <Link
        href={href(notes[0])}
        title={`${label} from “${notes[0].title}”`}
        className={actionButton}
      >
        <Icon className="h-3.5 w-3.5" />
        {label}
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={actionButton}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56"
      >
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          From which note?
        </DropdownMenuLabel>
        {notes.map((note) => (
          <DropdownMenuItem
            key={note.id}
            asChild
            className="cursor-pointer"
          >
            <Link href={href(note)}>
              <File className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{note.title}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
