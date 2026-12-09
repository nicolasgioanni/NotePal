"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  ideaSchema,
  similarIdeas,
  spamProblem,
  type Idea,
  type IdeaInput,
} from "@/lib/ideas";
import { VoteButton } from "./idea-row";

/**
 * The form for a new idea, and for an admin editing one (`editing`). While
 * a new title is typed, ideas that look like it are listed underneath so the
 * person can upvote one instead of posting it again.
 */
export const IdeaFormDialog = ({
  editing,
  ideas,
  onVote,
  onSave,
  onClose,
}: {
  editing?: Idea;
  ideas: Idea[];
  onVote: (idea: Idea) => void;
  /** Resolves when saved; rejects with the message to show. */
  onSave: (input: IdeaInput) => Promise<unknown>;
  onClose: () => void;
}) => {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const typed = useDeferredValue(title);
  const similar = useMemo(
    () => (editing ? [] : similarIdeas(typed, ideas)),
    [editing, typed, ideas]
  );

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = ideaSchema.safeParse({ title, description });
    const problem = parsed.success
      ? editing
        ? null
        : spamProblem(parsed.data)
      : (parsed.error.issues[0]?.message ?? "Check the form.");
    if (!parsed.success || problem) {
      setError(problem);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(parsed.data);
      onClose();
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message
          ? reason.message
          : "Couldn't save the idea."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit idea" : "Submit an idea"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Changes the title and description everyone sees."
              : "Describe one feature or change. Your idea starts with your own vote."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={save}
          className="flex flex-col gap-y-4"
        >
          <div className="flex flex-col gap-y-1.5">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="idea-title">Title</Label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {title.length}/{TITLE_MAX}
              </span>
            </div>
            <Input
              id="idea-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={TITLE_MAX}
              placeholder="Timed quizzes"
              autoComplete="off"
              autoFocus
              required
            />
          </div>

          {similar.length > 0 && (
            <div className="rounded-lg border bg-foreground/[0.02] p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Similar ideas already posted. If one matches yours, upvote it instead.
              </p>
              <ul className="mt-2 flex flex-col gap-y-2">
                {similar.map((idea) => (
                  <li
                    key={idea.id}
                    className="flex items-center gap-x-2.5"
                  >
                    <VoteButton
                      idea={idea}
                      onVote={onVote}
                      small
                    />
                    <span className="min-w-0 flex-1 break-words text-sm">
                      {idea.title}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-y-1.5">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="idea-description">
                Description{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {description.length}/{DESCRIPTION_MAX.toLocaleString("en-US")}
              </span>
            </div>
            <Textarea
              id="idea-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={DESCRIPTION_MAX}
              rows={5}
              placeholder="What it should do, and when you would use it."
            />
            <p className="text-xs text-muted-foreground">
              Basic Markdown works: **bold**, *italic*, `code`, lists and links.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Save" : "Submit idea"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
