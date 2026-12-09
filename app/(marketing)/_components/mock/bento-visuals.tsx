import {
  ArrowDown,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  File,
  Folder,
  FolderOpen,
  Globe,
  Search,
  Trash2,
  Undo2,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Mock } from "./app-window";

/* Small pictures for the "everything else" grid. */

function Result({
  icon: Icon,
  label,
  selected,
}: {
  icon: LucideIcon;
  label: string;
  selected?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex h-8 items-center gap-2 rounded-[5px] px-2 text-sm",
        selected && "bg-accent"
      )}
    >
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{label}</span>
    </div>
  );
}

export function SearchVisual() {
  return (
    <Mock
      label="The search palette with the query photo, showing a matching note and a matching quiz."
      className="mx-auto w-full max-w-[420px] overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-popover"
    >
      <div className="flex h-11 items-center gap-2 border-b px-3.5">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 truncate text-sm">
          photo
          <span className="lp-caret ml-px inline-block h-[1.1em] w-px translate-y-[3px] bg-foreground" />
        </span>
        <kbd className="rounded border px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground">
          ⌘K
        </kbd>
      </div>
      <div className="p-1">
        <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Notes
        </p>
        <Result
          icon={File}
          label="Photosynthesis"
          selected
        />
        <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Quizzes
        </p>
        <Result
          icon={WandSparkles}
          label="Photosynthesis Check"
        />
      </div>
    </Mock>
  );
}

const tree: {
  icon: LucideIcon;
  emoji?: string;
  label: string;
  level: number;
  open?: boolean;
}[] = [
  { icon: FolderOpen, emoji: "🧬", label: "Biology 101", level: 0, open: true },
  { icon: File, emoji: "🔬", label: "Cell Structure", level: 1 },
  { icon: File, emoji: "🌱", label: "Photosynthesis", level: 1 },
  { icon: Zap, label: "Cell Biology Basics", level: 1 },
  { icon: Folder, label: "Algorithms", level: 0, open: false },
];

export function FoldersVisual() {
  return (
    <Mock
      label="The sidebar's page tree. A note called Big-O Notation is being dragged into the Algorithms folder, which is highlighted. The Biology 101 folder is open and its notes have emoji icons."
      className="relative mx-auto flex w-full max-w-[250px] flex-col gap-y-[3px] rounded-lg border bg-sidebar p-2 pb-9"
    >
      {tree.map(({ icon: Icon, emoji, label, level, open }) => (
        <div
          key={label}
          className={cn(
            "nav-row",
            label === "Algorithms" && "bg-brand/15 text-foreground ring-1 ring-inset ring-brand/50"
          )}
          style={{ paddingLeft: 8 + level * 14 }}
        >
          {emoji ? (
            <span className="emoji h-[18px] w-[18px] shrink-0 text-[15px] text-foreground">
              {emoji}
            </span>
          ) : (
            <Icon />
          )}
          <span className="truncate">{label}</span>
          {open !== undefined &&
            (open ? (
              <ChevronDown className="ml-auto !h-3.5 !w-3.5" />
            ) : (
              <ChevronRight className="ml-auto !h-3.5 !w-3.5" />
            ))}
        </div>
      ))}
      <div className="absolute -right-3 bottom-2 flex h-[30px] w-[170px] rotate-2 items-center gap-2 rounded-md border bg-popover px-2 text-sm font-medium text-foreground shadow-popover">
        <File className="h-[18px] w-[18px] shrink-0 text-muted-foreground" />
        <span className="truncate">Big-O Notation</span>
      </div>
    </Mock>
  );
}

export function PublishVisual() {
  return (
    <Mock
      label="The Share menu of a note that is published to the web, with its public link, a Copy button, Unpublish and View site."
      className="mx-auto w-full max-w-[300px] rounded-lg bg-popover p-4 text-popover-foreground shadow-popover"
    >
      <div className="flex items-start gap-x-2.5">
        <Globe className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <div className="min-w-0">
          <p className="text-sm font-medium">Published to the web</p>
          <p className="text-xs text-muted-foreground">
            Anyone with the link can view this note.
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-x-1.5">
        <span className="flex h-8 min-w-0 flex-1 items-center rounded-md border border-input bg-foreground/[0.03] px-2 text-xs text-muted-foreground">
          <span className="truncate">https://…/p/photosynthesis</span>
        </span>
        <span className="flex h-8 shrink-0 items-center gap-x-1.5 rounded-md border border-input px-2.5 text-xs font-medium">
          <Copy className="h-3.5 w-3.5" />
          Copy
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Unpublish</span>
        <span className="flex h-7 items-center gap-x-1.5 rounded-md bg-brand px-2.5 font-medium text-brand-foreground">
          <ExternalLink className="h-3.5 w-3.5" />
          View site
        </span>
      </div>
    </Mock>
  );
}

function FormatChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-7 items-center rounded-md border bg-background px-2 text-xs font-medium">
      {children}
    </span>
  );
}

export function ImportExportVisual() {
  return (
    <Mock
      label="PDF, Word and Markdown files go into a note, and a note comes back out as Markdown, Word or PDF."
      className="mx-auto flex w-full max-w-[250px] flex-col items-center gap-y-2.5"
    >
      <div className="flex gap-1.5">
        <FormatChip>.pdf</FormatChip>
        <FormatChip>.docx</FormatChip>
        <FormatChip>.md</FormatChip>
      </div>
      <ArrowDown className="h-4 w-4 text-muted-foreground" />
      <div className="flex h-10 w-full items-center gap-2 rounded-lg border bg-sidebar px-3 text-sm font-medium">
        <span className="emoji h-[18px] w-[18px] shrink-0 text-[15px]">🌱</span>
        <span className="truncate">Photosynthesis</span>
      </div>
      <ArrowDown className="h-4 w-4 text-muted-foreground" />
      <div className="flex gap-1.5">
        <FormatChip>Markdown</FormatChip>
        <FormatChip>Word</FormatChip>
        <FormatChip>PDF</FormatChip>
      </div>
    </Mock>
  );
}

export function TrashVisual() {
  return (
    <Mock
      label="The trash, holding a note called Old study plan with a button to restore it and a button to delete it for good."
      className="mx-auto w-full max-w-[280px] overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-popover"
    >
      <div className="p-2">
        <div className="flex h-8 items-center gap-x-2 rounded-md bg-muted/70 px-2 ring-1 ring-inset ring-border">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate text-sm text-muted-foreground/70">
            Search pages in Trash
          </span>
        </div>
      </div>
      <div className="px-1 pb-1">
        <div className="flex h-9 items-center gap-2 rounded-[5px] bg-accent px-2 text-sm">
          <File className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">Old study plan</span>
          <span className="ml-auto flex shrink-0 items-center gap-x-1 text-muted-foreground">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-foreground/10 text-foreground">
              <Undo2 className="h-3.5 w-3.5" />
            </span>
            <span className="flex h-6 w-6 items-center justify-center">
              <Trash2 className="h-3.5 w-3.5" />
            </span>
          </span>
        </div>
      </div>
      <p className="border-t px-3 py-2 text-xs text-muted-foreground">
        Pages in Trash for over 30 days are deleted automatically.
      </p>
    </Mock>
  );
}
