"use client";

import { useMemo, useState } from "react";
import {
  Check,
  FilePlus2,
  FolderInput,
  FolderPlus,
  PencilLine,
  Smile,
  Star,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useResolveChatAction } from "@/hooks/use-ai-chat";
import type { ChatAction, ChatSourceType } from "@/models/types";
import { SourceChip, useWorkspaceItems } from "./source-chip";

const ICONS: Record<string, LucideIcon> = {
  create_note: FilePlus2,
  append_to_note: PencilLine,
  create_flashcard_deck: FilePlus2,
  create_quiz: FilePlus2,
  create_folder: FolderPlus,
  move_item: FolderInput,
  rename_item: PencilLine,
  set_favorite: Star,
  set_icon: Smile,
  delete_item: Trash2,
};

/** What a "create" tool makes, for the link to it once it exists. */
const CREATES: Record<string, ChatSourceType> = {
  create_note: "document",
  create_flashcard_deck: "flashcards",
  create_quiz: "quiz",
};

const asText = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * The content a change adds, as lines: a new note's Markdown, the text
 * added to a note, a deck's cards or a quiz's questions. Empty for changes
 * that add no content (moving, renaming, deleting...).
 */
const addedLines = (action: ChatAction): string[] => {
  let input: Record<string, unknown>;
  try {
    input = JSON.parse(action.input);
  } catch {
    return [];
  }
  if (action.tool === "create_note" || action.tool === "append_to_note") {
    const markdown = asText(input.markdown).trim();
    return markdown ? markdown.split("\n") : [];
  }
  if (action.tool === "create_flashcard_deck" && Array.isArray(input.cards)) {
    return input.cards.map(
      (card) => `${asText(card?.front)} — ${asText(card?.back)}`
    );
  }
  if (action.tool === "create_quiz" && Array.isArray(input.questions)) {
    return input.questions.map(
      (item) => `${asText(item?.question)} — ${asText(item?.answer)}`
    );
  }
  return [];
};

interface ActionCardProps {
  chatId: string;
  messageId: string;
  action: ChatAction;
  /** The answer is still being written, so it isn't saved yet. */
  disabled?: boolean;
}

/**
 * A change to the workspace from the assistant other than an edit to a
 * note's text (that one is a NoteEditCard): creating, adding to a note,
 * moving, renaming, favoriting, setting an icon or deleting. A proposal is
 * carried out only when the user accepts it. A change made in the "Accept
 * edits automatically" mode is already done, and is shown the same way.
 */
export const ActionCard = ({
  chatId,
  messageId,
  action,
  disabled,
}: ActionCardProps) => {
  const resolve = useResolveChatAction(chatId);
  const findItem = useWorkspaceItems();
  const [busy, setBusy] = useState<"accept" | "reject" | null>(null);
  // Why accepting didn't work, e.g. the note has been deleted since.
  const [problem, setProblem] = useState<string | null>(null);

  const lines = useMemo(() => addedLines(action), [action]);
  const Icon = ICONS[action.tool] ?? PencilLine;
  const made =
    action.resultId && CREATES[action.tool]
      ? findItem(CREATES[action.tool], action.resultId)
      : null;

  const decide = async (accept: boolean) => {
    setBusy(accept ? "accept" : "reject");
    try {
      const result = await resolve(messageId, action.id, accept);
      setProblem(result.error ?? null);
    } catch (error) {
      console.error("Resolving a proposal failed:", error);
      toast.error(
        accept ? "Couldn't carry out the change." : "Couldn't reject the change."
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border bg-background text-sm shadow-card dark:bg-card">
      <div className="flex items-start gap-2 px-3 py-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 break-words font-medium">
          {action.summary}
        </span>
      </div>

      {lines.length > 0 && (
        <div
          className="max-h-72 overflow-y-auto border-t py-1 text-[13px] leading-relaxed"
          aria-label="What it adds"
        >
          {lines.map((line, index) => (
            <div
              key={index}
              className="flex gap-2 bg-emerald-500/10 px-3 py-0.5"
            >
              <span
                aria-hidden
                className="w-3 shrink-0 select-none text-center font-mono text-muted-foreground"
              >
                +
              </span>
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                {line || " "}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2">
        {action.status === "accepted" ? (
          <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-muted-foreground">
            <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            {action.auto ? "Done without asking." : "Accepted and done."}
            {made && <SourceChip source={made} />}
          </span>
        ) : action.status === "rejected" ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <X className="h-4 w-4" />
            Rejected. Nothing was changed.
          </span>
        ) : (
          <>
            <span className="min-w-0 flex-1 text-muted-foreground">
              {problem
                ? `This couldn't be done: ${problem}`
                : "Nothing changes unless you accept."}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={disabled || !!busy}
              onClick={() => decide(false)}
            >
              Reject
            </Button>
            <Button
              size="sm"
              disabled={disabled || !!busy}
              onClick={() => decide(true)}
            >
              {busy === "accept" ? "Applying…" : "Accept"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
