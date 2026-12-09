"use client";

import { Fragment, useMemo, useState } from "react";
import { Check, FilePenLine, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useResolveNoteEdit } from "@/hooks/use-ai-chat";
import { diffLines, type DiffLine } from "@/lib/text-diff";
import { cn } from "@/lib/utils";
import type { NoteEdit } from "@/models/types";
import { SourceChip, useWorkspaceItems } from "./source-chip";

interface NoteEditCardProps {
  chatId: string;
  messageId: string;
  edit: NoteEdit;
  /** The answer is still being written, so it isn't saved yet. */
  disabled?: boolean;
  /** Asks the assistant to propose the edit again for the note as it is now. */
  onProposeAgain: (edit: NoteEdit) => void;
}

/**
 * A change to a note from the assistant, as a diff. A proposal changes the
 * note only when the user accepts it. An edit made in the "Accept edits
 * automatically" mode is already in the note, and is shown the same way.
 */
export const NoteEditCard = ({
  chatId,
  messageId,
  edit,
  disabled,
  onProposeAgain,
}: NoteEditCardProps) => {
  const resolve = useResolveNoteEdit(chatId);
  const note = useWorkspaceItems()("document", edit.noteId);
  const [busy, setBusy] = useState<"accept" | "reject" | null>(null);
  // Why accepting didn't work: the note was edited, or is gone.
  const [problem, setProblem] = useState<"changed" | "missing" | null>(null);

  const hunks = useMemo(
    () => edit.hunks.map((hunk) => diffLines(hunk.before, hunk.after)),
    [edit.hunks]
  );

  const decide = async (accept: boolean) => {
    setBusy(accept ? "accept" : "reject");
    try {
      const result = await resolve(messageId, edit.id, accept);
      setProblem(result === "changed" || result === "missing" ? result : null);
      return result;
    } catch (error) {
      console.error("Resolving a note edit failed:", error);
      toast.error(
        accept ? "Couldn't apply the edit." : "Couldn't reject the edit."
      );
    } finally {
      setBusy(null);
    }
  };

  const proposeAgain = async () => {
    // The old proposal can't be applied any more; a new one replaces it.
    if ((await decide(false)) === "rejected") onProposeAgain(edit);
  };

  const pending = edit.status === "pending";

  return (
    <div className="overflow-hidden rounded-lg border bg-background text-sm shadow-card dark:bg-card">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b px-3 py-2">
        <FilePenLine className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="font-medium">
          {edit.auto ? "Edited" : "Proposed edit to"}
        </span>
        {note ? (
          <SourceChip source={note} />
        ) : (
          <span className="font-medium">{edit.title}</span>
        )}
      </div>
      {edit.summary && (
        <p className="border-b px-3 py-2 text-muted-foreground">
          {edit.summary}
        </p>
      )}

      <div
        className="max-h-96 overflow-y-auto py-1 text-[13px] leading-relaxed"
        aria-label="Changes"
      >
        {hunks.map((lines, index) => (
          <Fragment key={index}>
            {index > 0 && <div className="my-1 border-t border-dashed" />}
            {lines.map((line, row) => (
              <Line
                key={row}
                line={line}
              />
            ))}
          </Fragment>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2">
        {!pending ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {edit.status === "accepted" ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                {edit.auto
                  ? "Applied without asking. The note was updated."
                  : "Accepted. The note was updated."}
              </>
            ) : (
              <>
                <X className="h-4 w-4" />
                Rejected. The note was not changed.
              </>
            )}
          </span>
        ) : problem === "missing" ? (
          <>
            <span className="min-w-0 flex-1 text-muted-foreground">
              This note has been deleted, so the edit can&apos;t be applied.
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={!!busy}
              onClick={() => decide(false)}
            >
              Reject
            </Button>
          </>
        ) : problem === "changed" ? (
          <>
            <span className="min-w-0 flex-1 text-muted-foreground">
              The note has changed since this edit was proposed, so it
              wasn&apos;t applied.
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={!!busy}
              onClick={() => decide(false)}
            >
              Reject
            </Button>
            <Button
              size="sm"
              disabled={!!busy}
              onClick={proposeAgain}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Propose again
            </Button>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 text-muted-foreground">
              The note changes only if you accept.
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

const lineStyles = {
  same: { row: "text-muted-foreground", sign: " ", mark: "" },
  removed: {
    row: "bg-red-500/10",
    sign: "−",
    mark: "rounded-sm bg-red-500/25 line-through decoration-red-500/60",
  },
  added: {
    row: "bg-emerald-500/10",
    sign: "+",
    mark: "rounded-sm bg-emerald-500/30",
  },
};

/** One line of the diff: a − or + in the margin, changed words marked. */
const Line = ({ line }: { line: DiffLine }) => {
  const style = lineStyles[line.type];
  return (
    // "relative" keeps the screen-reader label inside the scrolling list.
    <div className={cn("relative flex gap-2 px-3 py-0.5", style.row)}>
      <span
        aria-hidden
        className="w-3 shrink-0 select-none text-center font-mono text-muted-foreground"
      >
        {style.sign}
      </span>
      <span className="sr-only">
        {line.type === "removed" ? "Removed: " : line.type === "added" ? "Added: " : ""}
      </span>
      <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
        {line.parts.map((part, index) =>
          part.changed ? (
            <span
              key={index}
              className={style.mark}
            >
              {part.text}
            </span>
          ) : (
            part.text
          )
        )}
        {/* Keeps an empty line as tall as the others. */}
        {line.parts.every((part) => !part.text) && " "}
      </span>
    </div>
  );
};
