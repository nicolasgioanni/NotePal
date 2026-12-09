import {
  ArrowUp,
  ChevronsRight,
  CircleDot,
  CornerLeftUp,
  ListChecks,
  MessageSquareText,
  Play,
  Plus,
  Shuffle,
  TextCursorInput,
  ToggleLeft,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* Static recreations of NotePal's pages, built from the same tokens and
   utility classes as the real screens (see app/(main)). They are pictures:
   every one is wrapped in <Mock>, which exposes a single text alternative.
   The hero's window (hero-app.tsx) switches between them. */

interface MockProps {
  /** Text alternative read instead of the mockup's contents. */
  label: string;
  className?: string;
  children: React.ReactNode;
}

export function Mock({ label, className, children }: MockProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("lp-mock", className)}
    >
      {children}
    </div>
  );
}

/** The slim breadcrumb bar at the top of every page in the app. */
export function Topbar({
  icon: Icon,
  emoji,
  title,
  children,
}: {
  icon: LucideIcon;
  /** The page's emoji icon, shown instead of the default icon. */
  emoji?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-x-1.5 px-4 text-sm">
      {emoji ? (
        <span className="emoji h-4 w-4 shrink-0 text-[14px]">{emoji}</span>
      ) : (
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      )}
      <span className="truncate">{title}</span>
      {children && (
        <span className="ml-auto flex shrink-0 items-center gap-x-1 text-muted-foreground">
          {children}
        </span>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Note + chat                                                             */
/* ---------------------------------------------------------------------- */

const formula = "6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂";

export function NoteBody({ className }: { className?: string }) {
  return (
    <div className={cn("text-[14.5px] leading-6", className)}>
      <p className="text-[30px] font-bold leading-tight tracking-[-0.01em]">
        Photosynthesis
      </p>
      <p className="mt-1.5 flex items-center gap-x-1.5 text-sm text-muted-foreground">
        <CornerLeftUp className="h-3.5 w-3.5" />1 backlink
      </p>
      <p className="mt-3 text-[19px] font-semibold leading-snug">
        The big picture
      </p>
      <p className="mt-1.5">
        Photosynthesis turns light energy into chemical energy stored in
        glucose:
      </p>
      <p className="mt-1.5">
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px] text-destructive">
          {formula}
        </span>
      </p>
      <p className="mt-1.5">
        It happens in the <b className="font-semibold">chloroplasts</b>, mostly
        in leaf cells.
      </p>
      <p className="mt-5 text-[19px] font-semibold leading-snug">
        Stage 1: Light-dependent reactions
      </p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5">
        <li>
          Take place in the{" "}
          <b className="font-semibold">thylakoid membranes</b>.
        </li>
        <li>
          <b className="font-semibold">Chlorophyll</b> absorbs light, which
          splits water molecules and releases{" "}
          <b className="font-semibold">oxygen</b> as a by-product.
        </li>
        <li>
          The energy is stored in <b className="font-semibold">ATP</b> and{" "}
          <b className="font-semibold">NADPH</b>.
          <span className="lp-caret ml-px inline-block h-[1.1em] w-px translate-y-[3px] bg-foreground" />
        </li>
      </ul>
      <p className="mt-5 text-[19px] font-semibold leading-snug">
        Stage 2: The Calvin cycle
      </p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5">
        <li>
          Takes place in the <b className="font-semibold">stroma</b>.
        </li>
        <li>
          Uses ATP and NADPH to fix <b className="font-semibold">CO₂</b> into
          sugar.
        </li>
      </ul>
    </div>
  );
}

export function ChatPanel({ className }: { className?: string }) {
  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex h-11 shrink-0 items-center justify-between px-4 text-sm font-medium">
        Chat
        <ChevronsRight className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-y-3.5 overflow-hidden px-4 pt-2 text-[13px] leading-[1.55]">
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-3.5 py-1.5">
          What&apos;s the difference between the two stages?
        </p>
        <div>
          <p>
            Both happen in the chloroplast, but they do different jobs:
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>
              <b className="font-semibold">Light-dependent reactions</b> use
              light to split water, releasing oxygen and storing energy in ATP
              and NADPH.
            </li>
            <li>
              <b className="font-semibold">The Calvin cycle</b> spends that
              ATP and NADPH to fix CO₂ into sugar.
            </li>
          </ul>
        </div>
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-3.5 py-1.5">
          Where does each one happen?
        </p>
        <p>
          Stage 1 in the thylakoid membranes, stage 2 in the stroma.
        </p>
      </div>
      <div className="px-3 pb-3 pt-2">
        <div className="flex items-center gap-x-1 rounded-xl border bg-background py-1.5 pl-3 pr-1.5 shadow-card">
          <span className="flex-1 truncate py-1 text-sm text-muted-foreground">
            Ask NotePal anything...
          </span>
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
            <ArrowUp className="h-4 w-4" />
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Flashcard deck                                                          */
/* ---------------------------------------------------------------------- */

const cards = [
  ["What is the smallest unit of life?", "The cell"],
  ["Which organelle produces ATP?", "Mitochondria"],
  ["Where is a eukaryotic cell's DNA kept?", "In the nucleus"],
];

function Rows({ rows }: { rows: string[][] }) {
  return (
    <div className="flex flex-col divide-y overflow-hidden rounded-lg border">
      {rows.map(([question, answer]) => (
        <div
          key={question}
          className="flex px-4 py-2.5 text-sm"
        >
          <span className="w-1/2 font-medium">{question}</span>
          <span className="mx-4 w-px shrink-0 bg-border" />
          <span className="w-1/2 text-muted-foreground">{answer}</span>
        </div>
      ))}
    </div>
  );
}

function ListHeading({ title, count }: { title: string; count: number }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <p className="text-sm font-semibold">
        {title}
        <span className="ml-2 text-xs font-normal text-muted-foreground">
          {count}
        </span>
      </p>
      <Plus className="h-4 w-4 text-muted-foreground" />
    </div>
  );
}

/** The cards peeking out from under the top card of a deck. */
export function StackLayers({ offset }: { offset: number }) {
  return [2, 1].map((depth) => (
    <span
      key={depth}
      aria-hidden
      className="absolute inset-0 origin-bottom rounded-xl border bg-card shadow-card dark:border-foreground/10"
      style={{
        transform: `translateY(${depth * offset}px) scale(${1 - depth * 0.05})`,
      }}
    />
  ));
}

export function DeckView() {
  return (
    <Mock
      label="A flashcard deck called Cell Biology Basics: a stack of eight cards with the first question on top, a Start studying button and a Shuffle switch, then a list of every card with its answer."
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
    >
      <Topbar
        icon={Zap}
        title="Cell Biology Basics"
      />
      <div className="mx-auto w-full max-w-[680px] px-5 pt-5 sm:px-8">
        <p className="text-[28px] font-bold leading-tight tracking-[-0.01em]">
          Cell Biology Basics
        </p>
        <div className="mt-4 flex items-center gap-x-6 rounded-xl border bg-sidebar px-5 pb-6 pt-5 sm:px-7">
          <span className="relative hidden aspect-[3/2] w-[170px] shrink-0 min-[480px]:block">
            <StackLayers offset={6} />
            <span className="absolute inset-0 flex items-center justify-center rounded-xl border bg-card p-3 text-center text-[13px] font-semibold shadow-card">
              What is the smallest unit of life?
            </span>
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold">8 cards</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              One card at a time, question first. Mark what you know and repeat
              the rest.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex h-9 items-center gap-x-2 rounded-md bg-brand px-3.5 text-sm font-medium text-brand-foreground">
                <Play className="h-3.5 w-3.5 fill-current" />
                Start studying
              </span>
              <span className="inline-flex h-9 items-center gap-x-2 rounded-md border border-input bg-background px-3.5 text-sm font-medium">
                <Shuffle className="h-4 w-4" />
                Shuffle
              </span>
            </div>
          </div>
        </div>
        <div className="mt-5">
          <ListHeading
            title="Flashcards in this deck"
            count={8}
          />
          <Rows rows={cards} />
        </div>
      </div>
    </Mock>
  );
}

/* ---------------------------------------------------------------------- */
/* Quiz                                                                    */
/* ---------------------------------------------------------------------- */

export const questionTypes: { icon: LucideIcon; label: string }[] = [
  { icon: CircleDot, label: "Multiple choice" },
  { icon: ToggleLeft, label: "True / false" },
  { icon: ListChecks, label: "Multiple select" },
  { icon: TextCursorInput, label: "Fill in the blank" },
  { icon: MessageSquareText, label: "Short answer" },
];

/** Small gray chip naming a question type. */
export function TypeBadge({
  icon: Icon,
  label,
  count,
}: {
  icon: LucideIcon;
  label: string;
  count?: number;
}) {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-x-1.5 rounded-md bg-muted px-2 text-xs font-medium text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      {label}
      {count !== undefined && <span className="text-foreground/80">{count}</span>}
    </span>
  );
}

const typeCounts = [3, 1, 1, 1, 1];

const stats = [
  ["Best score", "100%", "7 of 7 correct"],
  ["Last score", "100%", "2 days ago"],
  ["Attempts", "3", "View history"],
];

const questions = [
  ["Where in the cell does photosynthesis take place?", "Chloroplasts"],
  ["Which gas is released as a by-product of photosynthesis?", "Oxygen"],
];

export function QuizView() {
  return (
    <Mock
      label="A quiz called Photosynthesis Check: seven questions of five types, a best score of 100 percent over three attempts, a Start quiz button and the list of questions."
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
    >
      <Topbar
        icon={WandSparkles}
        title="Photosynthesis Check"
      />
      <div className="mx-auto w-full max-w-[680px] px-5 pt-5 sm:px-8">
        <p className="text-[28px] font-bold leading-tight tracking-[-0.01em]">
          Photosynthesis Check
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-muted-foreground">7 questions</span>
          {questionTypes.map((type, index) => (
            <TypeBadge
              key={type.label}
              {...type}
              count={typeCounts[index]}
            />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 divide-x overflow-hidden rounded-lg border">
          {stats.map(([label, value, detail]) => (
            <div
              key={label}
              className="flex flex-col gap-y-0.5 px-3 py-2.5 sm:px-4"
            >
              <span className="section-label">{label}</span>
              <span className="text-2xl font-semibold tracking-tight">
                {value}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {detail}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-x-2">
          <span className="inline-flex h-9 items-center gap-x-2 rounded-md bg-brand px-3.5 text-sm font-medium text-brand-foreground">
            <Play className="h-3.5 w-3.5 fill-current" />
            Start quiz
          </span>
        </div>
        <div className="mt-5">
          <ListHeading
            title="Questions"
            count={7}
          />
          <Rows rows={questions} />
        </div>
      </div>
    </Mock>
  );
}
