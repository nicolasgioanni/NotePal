"use client";

import Link from "next/link";
import { File, WandSparkles, Zap } from "lucide-react";
import {
  useAllDocuments,
  useAllFlashcardDecks,
  useAllQuizzes,
} from "@/hooks/use-live-data";
import { sourceHref } from "@/lib/ai-chat/protocol";
import { cn } from "@/lib/utils";
import type { ChatSource, ChatSourceType } from "@/models/types";

export const sourceIcons = { document: File, flashcards: Zap, quiz: WandSparkles };

const chip =
  "not-prose inline-flex max-w-full items-center gap-1 rounded-md border bg-background px-1.5 align-middle text-[13px] font-medium leading-[22px] no-underline";

/**
 * A note, flashcard deck or quiz shown as a small button that opens it.
 * Used for references inside an answer and for its list of sources.
 */
export const SourceChip = ({
  source,
  className,
}: {
  source: ChatSource;
  className?: string;
}) => {
  const Icon = sourceIcons[source.type];
  return (
    <Link
      href={sourceHref(source)}
      title={source.title}
      className={cn(
        chip,
        "text-foreground transition-colors hover:bg-accent",
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{source.title}</span>
    </Link>
  );
};

/** A source that has been deleted since: same shape, but not a link. */
export const MissingSourceChip = ({ source }: { source: ChatSource }) => {
  const Icon = sourceIcons[source.type];
  return (
    <span
      title="This item was deleted"
      className={cn(chip, "text-muted-foreground line-through")}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{source.title}</span>
    </span>
  );
};

/**
 * Looks up the user's own notes, decks and quizzes by id. An id the model
 * made up, or one that has been deleted, isn't found.
 */
export const useWorkspaceItems = () => {
  const { documents } = useAllDocuments();
  const { flashcardDecks } = useAllFlashcardDecks();
  const { quizzes } = useAllQuizzes();

  return (type: ChatSourceType, id: string): ChatSource | null => {
    const list =
      type === "document"
        ? documents
        : type === "flashcards"
          ? flashcardDecks
          : quizzes;
    const item = list.find((candidate) => candidate.id === id);
    // The current title, in case the item was renamed after the answer.
    return item ? { type, id, title: item.title || "Untitled" } : null;
  };
};

/** Every note, deck and quiz the user has, for the composer's @ menu. */
export const useWorkspaceList = (): ChatSource[] => {
  const { documents } = useAllDocuments();
  const { flashcardDecks } = useAllFlashcardDecks();
  const { quizzes } = useAllQuizzes();

  const as = (type: ChatSourceType) => (item: { id?: string; title: string }) => ({
    type,
    id: item.id!,
    title: item.title || "Untitled",
  });
  return [
    ...documents.map(as("document")),
    ...flashcardDecks.map(as("flashcards")),
    ...quizzes.map(as("quiz")),
  ];
};
