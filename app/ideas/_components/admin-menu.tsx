"use client";

import { useRef, useState } from "react";
import { Eye, EyeOff, Loader2, Merge, MoreHorizontal, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  IDEA_STATUSES,
  STATUS_LABELS,
  isIdeaStatus,
  type Idea,
  type IdeaStatus,
} from "@/lib/ideas";
import { cn } from "@/lib/utils";

/** An admin's menu on one idea: status, edit, hide, merge. */
export const AdminMenu = ({
  idea,
  onStatus,
  onHidden,
  onEdit,
  onMerge,
}: {
  idea: Idea;
  onStatus: (status: IdeaStatus) => void;
  onHidden: (hidden: boolean) => void;
  onEdit: () => void;
  onMerge: () => void;
}) => {
  // Edit and Merge open a dialog. The menu would otherwise give focus back
  // to its button as it closes, taking it from the dialog's first field.
  const opensDialog = useRef(false);
  const openDialog = (open: () => void) => {
    opensDialog.current = true;
    setTimeout(open, 0);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Moderate “${idea.title}”`}
          className="-mr-1 -mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 data-[state=open]:bg-foreground/[0.055]"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56"
        onCloseAutoFocus={(event) => {
          if (opensDialog.current) event.preventDefault();
          opensDialog.current = false;
        }}
      >
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Status
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={idea.status}
          onValueChange={(value) => isIdeaStatus(value) && onStatus(value)}
        >
          {IDEA_STATUSES.map((status) => (
            <DropdownMenuRadioItem
              key={status}
              value={status}
              className="cursor-pointer"
            >
              {STATUS_LABELS[status]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() => openDialog(onEdit)}
        >
          <Pencil className="mr-2 h-4 w-4 text-muted-foreground" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() => onHidden(!idea.hidden)}
        >
          {idea.hidden ? (
            <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
          ) : (
            <EyeOff className="mr-2 h-4 w-4 text-muted-foreground" />
          )}
          {idea.hidden ? "Unhide" : "Hide"}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() => openDialog(onMerge)}
        >
          <Merge className="mr-2 h-4 w-4 text-muted-foreground" />
          Merge into another idea
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** Picks the idea a duplicate is merged into. */
export const MergeDialog = ({
  duplicate,
  ideas,
  onMerge,
  onClose,
}: {
  duplicate: Idea;
  ideas: Idea[];
  /** Resolves when merged. */
  onMerge: (into: string) => Promise<unknown>;
  onClose: () => void;
}) => {
  const [search, setSearch] = useState("");
  const [into, setInto] = useState<string | null>(null);
  const [merging, setMerging] = useState(false);

  const query = search.trim().toLowerCase();
  const candidates = ideas.filter(
    (idea) =>
      idea.id !== duplicate.id &&
      !idea.hidden &&
      (!query || idea.title.toLowerCase().includes(query))
  );

  const merge = async () => {
    if (!into) return;
    setMerging(true);
    try {
      await onMerge(into);
      onClose();
    } catch {
      // The mutation has shown a toast; stay open to try again.
    } finally {
      setMerging(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Merge into another idea</DialogTitle>
          <DialogDescription>
            People who voted for “{duplicate.title}” get a vote on the idea
            you choose, and “{duplicate.title}” is hidden.
          </DialogDescription>
        </DialogHeader>

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search ideas"
          aria-label="Search ideas"
        />
        <ul
          role="listbox"
          aria-label="Idea to merge into"
          className="-mx-1 flex max-h-64 flex-col overflow-y-auto"
        >
          {candidates.map((idea) => (
            <li key={idea.id}>
              <button
                type="button"
                role="option"
                aria-selected={into === idea.id}
                onClick={() => setInto(idea.id)}
                className={cn(
                  "flex w-full items-center gap-x-2 rounded-md px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:ring-2 focus-visible:ring-ring/60",
                  into === idea.id && "bg-brand/10 text-brand hover:bg-brand/10"
                )}
              >
                <span className="min-w-0 flex-1 break-words">{idea.title}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {idea.voteCount} {idea.voteCount === 1 ? "vote" : "votes"}
                </span>
              </button>
            </li>
          ))}
          {candidates.length === 0 && (
            <li className="px-2 py-3 text-sm text-muted-foreground">
              No other ideas match.
            </li>
          )}
        </ul>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!into || merging}
            onClick={() => void merge()}
          >
            {merging && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Merge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
