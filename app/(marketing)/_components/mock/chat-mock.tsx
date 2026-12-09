import {
  ArrowUp,
  ChevronRight,
  Copy,
  File,
  Plus,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* The pieces of an AI chat (app/(main)/(routes)/ai), drawn with the same
   classes as the real ones. Nothing here talks to a model: the conversations
   on the landing page are written out by hand. */

export type ItemType = "note" | "deck" | "quiz";

const itemIcons: Record<ItemType, LucideIcon> = {
  note: File,
  deck: Zap,
  quiz: WandSparkles,
};

interface ChipProps {
  type?: ItemType;
  title: string;
  /** Makes the chip a button. Without it the chip is part of a picture. */
  onOpen?: () => void;
  className?: string;
}

/** A note, deck or quiz named inside a message. */
export function Chip({ type = "note", title, onOpen, className }: ChipProps) {
  const Icon = itemIcons[type];
  const classes = cn(
    "inline-flex max-w-full items-center gap-1 rounded-md border bg-background px-1.5 align-middle text-[13px] font-medium leading-[22px] text-foreground",
    className
  );
  const content = (
    <>
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{title}</span>
    </>
  );

  return onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${title}`}
      className={cn(
        classes,
        "outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60"
      )}
    >
      {content}
    </button>
  ) : (
    <span className={classes}>{content}</span>
  );
}

/** The user's side of a chat: a bubble on the right. */
export function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <p className="max-w-[85%] self-end rounded-[18px] bg-muted px-4 py-2 text-[14.5px] leading-relaxed">
      {children}
    </p>
  );
}

interface SourcesProps {
  label: string;
  open: boolean;
  /** Makes the label a button that shows and hides the list. */
  onToggle?: () => void;
  children: React.ReactNode;
}

/** "Read 2 notes", which opens into the notes themselves. */
export function Sources({ label, open, onToggle, children }: SourcesProps) {
  const classes =
    "-ml-1 flex w-fit items-center gap-1 rounded-md px-1 py-0.5 text-[13px] font-medium text-muted-foreground";
  const content = (
    <>
      <ChevronRight
        className={cn(
          "h-3.5 w-3.5 motion-safe:transition-transform",
          open && "rotate-90"
        )}
      />
      {label}
    </>
  );

  return (
    <div className="flex flex-col gap-1.5">
      {onToggle ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className={cn(
            classes,
            "outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          )}
        >
          {content}
        </button>
      ) : (
        <p className={classes}>{content}</p>
      )}
      {open && <div className="flex flex-wrap gap-1.5 pl-3.5">{children}</div>}
    </div>
  );
}

const actions: { icon: LucideIcon; label: string }[] = [
  { icon: Copy, label: "Copy" },
  { icon: Zap, label: "Make flashcards" },
  { icon: WandSparkles, label: "Make a quiz" },
];

/** What you can do with a finished answer. A picture, not buttons. */
export function AnswerActions() {
  return (
    <div
      aria-hidden
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-medium text-muted-foreground"
    >
      {actions.map(({ icon: Icon, label }) => (
        <span
          key={label}
          className="flex h-7 items-center gap-1.5"
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </span>
      ))}
    </div>
  );
}

/** The message box as a picture. `children` replaces the placeholder. */
export function ComposerPicture({
  placeholder = "Ask anything, or type @ to mention a note",
  children,
  className,
}: {
  placeholder?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex w-full flex-col gap-1 rounded-[20px] border bg-background p-2 shadow-card dark:bg-card",
        className
      )}
    >
      <div className="min-h-8 px-2.5 pt-2 text-[14.5px]">
        {children ?? (
          <span className="text-muted-foreground/70">{placeholder}</span>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground">
          <Plus className="h-[18px] w-[18px]" />
        </span>
        <span
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full bg-brand text-brand-foreground",
            !children && "opacity-35"
          )}
        >
          <ArrowUp className="h-[18px] w-[18px]" />
        </span>
      </div>
    </div>
  );
}
