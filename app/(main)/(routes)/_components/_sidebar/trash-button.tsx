"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  File,
  Folder,
  Search,
  Trash2,
  Undo2,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { purgeExpiredTrash } from "@/db/firebase/trash";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  useAllFolders,
  useTrash,
  type TrashedItem,
} from "@/hooks/use-live-data";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useScrollFade } from "@/hooks/use-scroll-fade";
import {
  useDeleteForever,
  useEmptyTrash,
  useRestoreItem,
} from "@/hooks/use-mutations";
import type { TreeEntity } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { DeleteAlertDialog } from "../delete-alert-dialog";

type Entry = { entity: TreeEntity; item: TrashedItem };

const kinds: Record<TreeEntity, { icon: LucideIcon; path?: string }> = {
  folders: { icon: Folder },
  documents: { icon: File, path: "documents" },
  flashcardDecks: { icon: Zap, path: "flashcards" },
  quizzes: { icon: WandSparkles, path: "quiz" },
};
const entities = Object.keys(kinds) as TreeEntity[];

/** Dates from Firestore are Timestamps; optimistic ones are Dates. */
const toMillis = (value: unknown) => {
  if (value instanceof Date) return value.getTime();
  const timestamp = value as { toMillis?: () => number } | null | undefined;
  return timestamp?.toMillis?.() ?? 0;
};

const timeAgo = (then: number) => {
  const minutes = Math.floor((Date.now() - then) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
};

/** Removes anything older than 30 days; failing is fine, it runs again. */
const purge = () => void purgeExpiredTrash().catch(() => {});

/** The "Trash" row at the bottom of the sidebar, which opens the trash. */
export function TrashButton() {
  const [open, setOpen] = useState(false);
  const userId = useCurrentUser()?.id;
  const isDesktop = useMediaQuery("(min-width: 768px)");

  // Once per visit, and again whenever the trash is opened (see TrashPanel).
  useEffect(() => {
    if (userId) purge();
  }, [userId]);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <button className="nav-row data-[state=open]:bg-foreground/[0.055]">
          <Trash2 />
          <span className="truncate">Trash</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={isDesktop ? "right" : "top"}
        align={isDesktop ? "end" : "start"}
        sideOffset={8}
        collisionPadding={12}
        className="flex max-h-[min(460px,calc(100vh-24px))] w-[min(400px,calc(100vw-24px))] flex-col p-0"
      >
        <TrashPanel onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export function TrashPanel({ onNavigate }: { onNavigate: () => void }) {
  const router = useRouter();
  const params = useParams();
  const trash = useTrash();
  const { folders } = useAllFolders();
  const restore = useRestoreItem();
  const deleteForever = useDeleteForever();
  const emptyTrash = useEmptyTrash();
  const [search, setSearch] = useState("");
  const { ref: fadeRef } = useScrollFade();
  // What the confirmation is about; kept after it closes so its text
  // doesn't change while it fades out.
  const [target, setTarget] = useState<Entry | "all">("all");
  const [confirming, setConfirming] = useState(false);
  const confirm = (what: Entry | "all") => {
    setTarget(what);
    setConfirming(true);
  };

  useEffect(purge, []);

  const isLoading = entities.some((entity) => trash[entity] === undefined);
  const all: Entry[] = entities.flatMap((entity) =>
    (trash[entity] ?? []).map((item) => ({ entity, item }))
  );
  // What went to the trash inside a folder is part of that folder's entry.
  const entries = all
    .filter(({ item }) => !item.trashedWith)
    .sort((a, b) => toMillis(b.item.deletedAt) - toMillis(a.item.deletedAt));
  const term = search.trim().toLowerCase();
  const shown = entries.filter(({ item }) =>
    item.title.toLowerCase().includes(term)
  );

  const folderTitles = new Map(
    [...folders, ...(trash.folders ?? [])].map((f) => [f.id, f.title])
  );
  const contentsOf = (id?: string) =>
    all.filter(({ item }) => item.trashedWith === id);

  const openId =
    params.documentId ?? params.flashcardDeckId ?? params.quizId;
  /** Leave the open page if it is about to be deleted for good. */
  const leaveIfDeleting = (deleted: Entry[]) => {
    if (deleted.some(({ item }) => item.id === openId)) {
      router.push("/dashboard");
    }
  };

  const confirmDelete = () => {
    if (target === "all") {
      leaveIfDeleting(all);
      emptyTrash.mutate();
    } else {
      leaveIfDeleting([target, ...contentsOf(target.item.id)]);
      deleteForever.mutate(target);
    }
  };

  return (
    <>
      <div className="p-2">
        <label className="flex h-8 items-center gap-x-2 rounded-md bg-muted/70 px-2 ring-1 ring-inset ring-border focus-within:ring-ring/60">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pages in Trash"
            aria-label="Search pages in Trash"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
          />
        </label>
      </div>

      <div
        ref={fadeRef}
        className="min-h-0 flex-1 overflow-y-auto px-1 pb-1"
      >
        {isLoading ? (
          <div className="flex flex-col gap-y-2 p-2">
            <Skeleton className="h-4 w-2/3 rounded" />
            <Skeleton className="h-4 w-1/2 rounded" />
          </div>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center gap-y-2 px-4 py-8 text-center text-sm text-muted-foreground">
            <Trash2 className="h-7 w-7 opacity-50" />
            {entries.length === 0 ? "Trash is empty" : "No results"}
          </div>
        ) : (
          <ul className="flex flex-col gap-y-px">
            {shown.map((entry) => (
              <TrashRow
                key={entry.item.id}
                entry={entry}
                location={
                  folderTitles.get(entry.item.parentFolderId ?? "") ??
                  "Documents"
                }
                itemsInside={
                  entry.entity === "folders"
                    ? contentsOf(entry.item.id).length
                    : undefined
                }
                onOpen={(path) => {
                  router.push(`/${path}/${entry.item.id}`);
                  onNavigate();
                }}
                onRestore={() => restore.mutate(entry)}
                onDelete={() => confirm(entry)}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="flex min-h-9 items-center justify-between gap-x-3 border-t bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
        <span>Pages in Trash for over 30 days are deleted automatically.</span>
        {entries.length > 0 && (
          <button
            className="shrink-0 rounded px-1.5 py-1 font-medium outline-none transition-colors hover:bg-foreground/[0.07] hover:text-destructive focus-visible:bg-foreground/[0.07]"
            onClick={() => confirm("all")}
          >
            Empty trash
          </button>
        )}
      </div>

      <DeleteAlertDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={confirmDelete}
        title={
          target === "all"
            ? "Empty the trash?"
            : `Delete "${target.item.title}" permanently?`
        }
        description={
          target === "all"
            ? "Everything in the trash will be deleted forever. This can't be undone."
            : undefined
        }
        confirmLabel={target === "all" ? "Empty trash" : "Delete"}
      />
    </>
  );
}

interface TrashRowProps {
  entry: Entry;
  location: string;
  /** For folders: how many things went to the trash inside it. */
  itemsInside?: number;
  onOpen: (path: string) => void;
  onRestore: () => void;
  onDelete: () => void;
}

function TrashRow({
  entry: { entity, item },
  location,
  itemsInside,
  onOpen,
  onRestore,
  onDelete,
}: TrashRowProps) {
  const { icon: Icon, path } = kinds[entity];

  const details = [
    location,
    itemsInside !== undefined &&
      `${itemsInside} ${itemsInside === 1 ? "item" : "items"}`,
    timeAgo(toMillis(item.deletedAt)),
  ].filter(Boolean);

  const label = (
    <>
      <Icon className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium text-foreground">
          {item.title}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {details.join(" · ")}
        </span>
      </span>
    </>
  );
  const labelClass = "flex min-w-0 flex-1 items-center gap-x-2.5 text-left";

  return (
    <li className="group flex items-center gap-x-1 rounded-md px-2 py-1 hover:bg-foreground/[0.055] focus-within:bg-foreground/[0.055]">
      {path ? (
        <button
          className={cn(labelClass, "outline-none")}
          onClick={() => onOpen(path)}
        >
          {label}
        </button>
      ) : (
        <div className={labelClass}>{label}</div>
      )}
      <RowAction
        label="Restore"
        icon={Undo2}
        onClick={onRestore}
      />
      <RowAction
        label="Delete permanently"
        icon={Trash2}
        onClick={onDelete}
      />
    </li>
  );
}

function RowAction({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          aria-label={label}
          onClick={onClick}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground outline-none transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground"
        >
          <Icon className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
