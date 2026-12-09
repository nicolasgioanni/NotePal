"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  STATUS_LABELS,
  type Idea,
  type IdeaStatus,
  type IdeaViewer,
} from "@/lib/ideas";
import { cn } from "@/lib/utils";
import { AdminMenu, MergeDialog } from "./admin-menu";
import { IdeaFormDialog } from "./idea-form-dialog";
import { IdeaRow } from "./idea-row";
import { SignInDialog, type SignInReason } from "./sign-in-dialog";
import {
  useAdminChange,
  useIdeas,
  useMergeIdea,
  useSeedIdeas,
  useSubmitIdea,
  useVote,
} from "./use-ideas";

type Sort = "top" | "new";
/** "all" is every status except Declined, which has a filter of its own. */
type StatusFilter = "all" | IdeaStatus;

const SORTS: { value: Sort; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "new", label: "New" },
];

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: STATUS_LABELS.open },
  { value: "planned", label: STATUS_LABELS.planned },
  { value: "in_progress", label: STATUS_LABELS.in_progress },
  { value: "done", label: STATUS_LABELS.done },
  { value: "declined", label: STATUS_LABELS.declined },
];

const chip = (active: boolean) =>
  cn(
    "flex h-7 shrink-0 items-center rounded-md px-2.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
    active
      ? "bg-foreground/[0.08] font-medium text-foreground"
      : "text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground"
  );

/** The list of ideas with its search, sort and filters, and the dialogs. */
export function IdeasBoard({
  initialIdeas,
  loadedAt,
  viewer,
}: {
  initialIdeas: Idea[];
  /** When the server read `initialIdeas`. */
  loadedAt: number;
  viewer: IdeaViewer;
}) {
  const ideas = useIdeas(initialIdeas, loadedAt);
  const vote = useVote();
  const submit = useSubmitIdea();
  const change = useAdminChange();
  const merge = useMergeIdea();
  const seed = useSeedIdeas();

  const [sort, setSort] = useState<Sort>("top");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [signIn, setSignIn] = useState<SignInReason | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mergingId, setMergingId] = useState<string | null>(null);

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();
    return ideas
      .filter((idea) =>
        status === "all" ? idea.status !== "declined" : idea.status === status
      )
      .filter(
        (idea) =>
          !query ||
          idea.title.toLowerCase().includes(query) ||
          idea.description.toLowerCase().includes(query)
      )
      .sort((a, b) =>
        sort === "top"
          ? b.voteCount - a.voteCount || b.createdAt - a.createdAt
          : b.createdAt - a.createdAt
      );
  }, [ideas, search, sort, status]);

  const onVote = (idea: Idea) => {
    if (!viewer.signedIn) setSignIn("vote");
    else vote.mutate({ id: idea.id, voted: !idea.voted });
  };

  const editing = ideas.find((idea) => idea.id === editingId);
  const merging = ideas.find((idea) => idea.id === mergingId);

  return (
    <>
      <div className="flex flex-col gap-y-3">
        <div className="flex items-center gap-x-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search ideas"
              aria-label="Search ideas"
              className="h-9 pl-8"
            />
          </div>
          <Button
            onClick={() =>
              viewer.signedIn ? setSubmitting(true) : setSignIn("submit")
            }
            className="shrink-0"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Submit an idea
          </Button>
        </div>

        {/* On a phone the statuses scroll sideways and the sort stays put. */}
        <div className="flex items-center justify-between gap-x-3">
          <div
            role="group"
            aria-label="Filter by status"
            className="-mx-1 flex min-w-0 gap-0.5 overflow-x-auto px-1 py-0.5 scrollbar-none"
          >
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
                className={chip(status === value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="Sort"
            className="flex shrink-0 gap-0.5 rounded-lg border p-0.5"
          >
            {SORTS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={sort === value}
                onClick={() => setSort(value)}
                className={cn(chip(sort === value), "h-6 px-2")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {shown.length > 0 ? (
        <ul className="mt-2 divide-y">
          {shown.map((idea) => (
            <IdeaRow
              key={idea.id}
              idea={idea}
              onVote={onVote}
              menu={
                viewer.isAdmin && (
                  <AdminMenu
                    idea={idea}
                    onStatus={(next) =>
                      next !== idea.status &&
                      change.mutate({ id: idea.id, status: next })
                    }
                    onHidden={(hidden) => change.mutate({ id: idea.id, hidden })}
                    onEdit={() => setEditingId(idea.id)}
                    onMerge={() => setMergingId(idea.id)}
                  />
                )
              }
            />
          ))}
        </ul>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-y-3 rounded-xl border border-dashed px-6 py-14 text-center">
          {ideas.length === 0 ? (
            <>
              <p className="text-sm font-medium">No ideas yet</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                Ideas people submit are listed here, with the most upvoted first.
              </p>
              {viewer.isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={seed.isPending}
                  onClick={() => seed.mutate()}
                >
                  {seed.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Add starter ideas
                </Button>
              )}
            </>
          ) : (
            <>
              <p className="text-sm font-medium">No ideas match</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                {search.trim()
                  ? "Nothing matches this search with the selected status."
                  : "No ideas have this status."}
              </p>
            </>
          )}
        </div>
      )}

      <SignInDialog
        reason={signIn}
        onClose={() => setSignIn(null)}
      />

      {submitting && (
        <IdeaFormDialog
          ideas={ideas}
          onVote={onVote}
          onSave={(input) => submit.mutateAsync(input)}
          onClose={() => setSubmitting(false)}
        />
      )}
      {editing && (
        <IdeaFormDialog
          editing={editing}
          ideas={ideas}
          onVote={onVote}
          onSave={(input) => change.mutateAsync({ id: editing.id, input })}
          onClose={() => setEditingId(null)}
        />
      )}
      {merging && (
        <MergeDialog
          duplicate={merging}
          ideas={ideas}
          onMerge={(into) => merge.mutateAsync({ id: merging.id, into })}
          onClose={() => setMergingId(null)}
        />
      )}
    </>
  );
}
