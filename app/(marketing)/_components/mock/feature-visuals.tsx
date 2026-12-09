import {
  ArrowDownWideNarrow,
  ArrowUp,
  CheckCheck,
  CheckCircle,
  CircleSlash2,
  Code,
  CornerLeftUp,
  File,
  GalleryHorizontalEnd,
  Heading1,
  Home,
  List,
  ListTodo,
  MessageCircle,
  MessageCirclePlus,
  Pencil,
  RefreshCcwDot,
  Sparkles,
  StepForward,
  Text,
  TextQuote,
  Trash,
  WrapText,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Mock, questionTypes, TypeBadge } from "./app-window";
import {
  AnswerActions,
  Chip,
  ComposerPicture,
  Sources,
  UserBubble,
  type ItemType,
} from "./chat-mock";

/* The larger pictures inside the feature sections. Each recreates one real
   state of the app; labels and wording match the UI. */

const popover = "rounded-lg bg-popover text-popover-foreground shadow-popover";

/* ---------------------------------------------------------------------- */
/* Editor                                                                  */
/* ---------------------------------------------------------------------- */

const aiCommands: { icon: LucideIcon; label: string; selected?: boolean }[] = [
  { icon: RefreshCcwDot, label: "Improve writing" },
  { icon: CheckCheck, label: "Fix grammar" },
  { icon: ArrowDownWideNarrow, label: "Make shorter", selected: true },
  { icon: WrapText, label: "Make longer" },
];

function AiCommand({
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
        "flex h-8 items-center gap-2.5 rounded-[5px] px-2 text-sm",
        selected && "bg-accent"
      )}
    >
      <Icon className="h-4 w-4 text-muted-foreground" />
      {label}
    </div>
  );
}

export function AskAiVisual() {
  return (
    <Mock
      label="A note in the NotePal editor. One sentence is selected and the Ask AI menu is open beneath it, offering Improve writing, Fix grammar, Make shorter, Make longer and Continue writing."
      className="lp-window mx-auto w-full max-w-[640px] rounded-xl border bg-background px-5 py-6 text-[14.5px] leading-6 sm:px-9 sm:py-8"
    >
      <p className="text-[19px] font-semibold leading-snug">Limiting factors</p>
      <p className="mt-1.5">
        The rate of photosynthesis depends on whichever input is in shortest
        supply.{" "}
        <span className="rounded-[3px] bg-brand/15 box-decoration-clone px-0.5 py-[3px]">
          In low light the light-dependent reactions slow down first, which
          starves the Calvin cycle of the ATP and NADPH it needs to keep fixing
          carbon.
        </span>{" "}
        Past a certain point more light makes no difference.
      </p>
      <div className={cn(popover, "mt-3 w-full max-w-[340px] overflow-hidden")}>
        <div className="flex h-10 items-center gap-2 border-b px-3">
          <Sparkles className="h-4 w-4 shrink-0 text-brand" />
          <span className="flex-1 truncate text-sm text-muted-foreground">
            Ask AI to edit this text
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground opacity-35">
            <ArrowUp className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="p-1">
          <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
            Edit selection
          </p>
          {aiCommands.map((command) => (
            <AiCommand
              key={command.label}
              {...command}
            />
          ))}
        </div>
        <div className="border-t p-1">
          <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
            Write
          </p>
          <AiCommand
            icon={StepForward}
            label="Continue writing"
          />
        </div>
      </div>
    </Mock>
  );
}

const blocks: { icon: LucideIcon; label: string; hint?: string }[] = [
  { icon: Text, label: "Text" },
  { icon: Heading1, label: "Heading 1", hint: "#" },
  { icon: List, label: "Bullet List", hint: "-" },
  { icon: ListTodo, label: "To-do List", hint: "[]" },
  { icon: TextQuote, label: "Quote", hint: ">" },
  { icon: Code, label: "Code", hint: "```" },
];

export function SlashMenuVisual() {
  return (
    <Mock
      label="The slash menu, listing blocks to insert: Text, Heading 1, Bullet List, To-do List, Quote and Code."
      className="mx-auto w-full max-w-[250px]"
    >
      <p className="text-[14.5px] leading-6">
        /
        <span className="lp-caret ml-px inline-block h-[1.1em] w-px translate-y-[3px] bg-foreground" />
      </p>
      <div className={cn(popover, "mt-1.5 p-1")}>
        {blocks.map(({ icon: Icon, label, hint }, index) => (
          <div
            key={label}
            className={cn(
              "flex h-8 items-center gap-x-2.5 rounded-[5px] px-2 text-sm",
              index === 1 && "bg-accent"
            )}
          >
            <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{label}</span>
            <span className="ml-auto pl-2 text-xs text-muted-foreground/70">
              {hint}
            </span>
          </div>
        ))}
      </div>
    </Mock>
  );
}

const linkResults: { emoji?: string; title: string }[] = [
  { emoji: "🌱", title: "Photosynthesis" },
  { emoji: "🔬", title: "Cell Structure" },
];

export function LinkVisual() {
  return (
    <Mock
      label="Typing two square brackets and the letters ph in a note opens a list of notes to link to, with Photosynthesis selected. Under the title of the linked note it says 1 backlink."
      className="mx-auto w-full max-w-[280px]"
    >
      <p className="text-[14.5px] leading-6">
        Chloroplasts capture light. More in [[ph
        <span className="lp-caret ml-px inline-block h-[1.1em] w-px translate-y-[3px] bg-foreground" />
      </p>
      <div className={cn(popover, "mt-1.5 p-1")}>
        <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Link to note
        </p>
        {linkResults.map(({ emoji, title }, index) => (
          <div
            key={title}
            className={cn(
              "flex h-8 items-center gap-x-2.5 rounded-[5px] px-2 text-sm",
              index === 0 && "bg-accent"
            )}
          >
            <span className="emoji h-4 w-4 shrink-0 text-[14px]">{emoji}</span>
            <span className="truncate">{title}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-x-1.5 text-sm text-muted-foreground">
        <CornerLeftUp className="h-3.5 w-3.5" />1 backlink
        <span className="text-muted-foreground/70">on Photosynthesis</span>
      </p>
    </Mock>
  );
}

/* ---------------------------------------------------------------------- */
/* AI chat                                                                 */
/* ---------------------------------------------------------------------- */

const comparison = [
  ["", "Light reactions", "Calvin cycle"],
  ["Where", "Thylakoid membranes", "Stroma"],
  ["Needs", "Light and water", "ATP, NADPH and CO₂"],
  ["Makes", "ATP, NADPH, oxygen", "Sugar"],
];

export function AiChatVisual() {
  return (
    <Mock
      label="A chat with NotePal AI. The student asks it to compare the two stages in the Photosynthesis note. NotePal reads two notes, answers with a short table, and names the Cell Structure note it also used. Under the answer are Copy, Make flashcards and Make a quiz."
      className="lp-window mx-auto flex w-full max-w-[640px] flex-col gap-5 rounded-xl border bg-background p-5 sm:p-7"
    >
      <UserBubble>
        Compare the two stages in{" "}
        <Chip
          title="Photosynthesis"
          className="border-transparent bg-background"
        />
      </UserBubble>
      <div className="flex flex-col gap-2.5">
        <Sources
          label="Read 2 notes"
          open
        >
          <Chip title="Photosynthesis" />
          <Chip title="Cell Structure" />
        </Sources>
        <div className="text-[14.5px] leading-relaxed">
          <p>Both run in the chloroplast, one feeding the other:</p>
          <div className="mt-3 grid grid-cols-[auto_1fr_1fr] text-[13px] leading-5">
            {comparison.map((row, rowIndex) =>
              row.map((cell, cellIndex) => (
                <span
                  key={`${rowIndex}-${cellIndex}`}
                  className={cn(
                    "border-b py-1.5 pr-3",
                    rowIndex === 0 && "font-semibold",
                    cellIndex === 0 && "text-muted-foreground"
                  )}
                >
                  {cell}
                </span>
              ))
            )}
          </div>
          <p className="mt-3">
            The second cannot run without the first. Your{" "}
            <Chip title="Cell Structure" /> note has where chloroplasts sit in
            the cell.
          </p>
        </div>
        <AnswerActions />
      </div>
    </Mock>
  );
}

const mentionResults: { type: ItemType; title: string }[] = [
  { type: "note", title: "Cell Structure" },
  { type: "deck", title: "Cell Biology Basics" },
];

export function MentionVisual() {
  return (
    <Mock
      label="The message box with a question being typed: Quiz me on, followed by an at sign and the letters cell. A menu offers the note Cell Structure and the flashcard deck Cell Biology Basics."
      className="mx-auto w-full max-w-[320px]"
    >
      <div className={cn(popover, "mb-1.5 w-[230px] p-1")}>
        {mentionResults.map(({ type, title }, index) => {
          const Icon = type === "note" ? File : Zap;
          return (
            <div
              key={title}
              className={cn(
                "flex h-8 items-center gap-x-2.5 rounded-[5px] px-2 text-sm",
                index === 0 && "bg-accent"
              )}
            >
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{title}</span>
            </div>
          );
        })}
      </div>
      <ComposerPicture>
        Quiz me on @cell
        <span className="lp-caret ml-px inline-block h-[1.1em] w-px translate-y-[3px] bg-foreground" />
      </ComposerPicture>
    </Mock>
  );
}

const history: { label: string; chats: string[] }[] = [
  { label: "Today", chats: ["Friday's biology test"] },
  {
    label: "Previous 7 days",
    chats: ["Big-O in plain words", "Calvin cycle, step by step"],
  },
];

export function ChatHistoryVisual() {
  return (
    <Mock
      label="The sidebar's Chat tab: a New chat row, then saved chats under Today and Previous 7 days."
      className="mx-auto flex w-full max-w-[250px] flex-col rounded-lg border bg-sidebar p-2"
    >
      <div className="flex gap-1 text-sm font-medium text-muted-foreground">
        <span className="flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-full">
          <Home className="h-4 w-4" />
          Home
        </span>
        <span className="flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-full bg-foreground/[0.08] text-foreground">
          <MessageCircle className="h-4 w-4" />
          Chat
        </span>
      </div>
      <div className="nav-row mt-2">
        <MessageCirclePlus />
        <span className="truncate">New chat</span>
      </div>
      {history.map(({ label, chats }) => (
        <div
          key={label}
          className="mt-2 flex flex-col gap-y-[3px]"
        >
          <div className="flex h-[30px] items-center px-2">
            <span className="section-label">{label}</span>
          </div>
          {chats.map((chat, index) => (
            <div
              key={chat}
              className="nav-row"
              data-active={label === "Today" && index === 0}
            >
              <span className="truncate">{chat}</span>
            </div>
          ))}
        </div>
      ))}
    </Mock>
  );
}

/* ---------------------------------------------------------------------- */
/* Flashcards                                                              */
/* ---------------------------------------------------------------------- */

export function GenerateDeckVisual() {
  return (
    <Mock
      label="The new flashcards form: the Photosynthesis note is selected, the deck size is set to 10 cards, and a Generate button."
      className="mx-auto w-full max-w-[300px]"
    >
      <div className="flex gap-1 text-sm font-medium text-muted-foreground">
        <span className="flex h-8 items-center rounded-full bg-accent px-3 text-foreground">
          Notes
        </span>
        <span className="flex h-8 items-center rounded-full px-3">Custom</span>
      </div>
      <div className="mt-3 flex h-[68px] items-center justify-center gap-x-2 rounded-lg border border-dashed border-input bg-sidebar/60 text-muted-foreground">
        <File className="h-4 w-4" />
        <span className="text-sm font-medium text-foreground">
          Photosynthesis
        </span>
      </div>
      <div className="mt-3 flex gap-2">
        <span className="flex h-9 flex-1 items-center gap-x-2 rounded-md border border-input px-3.5 text-sm font-medium">
          <GalleryHorizontalEnd className="h-4 w-4" />
          10 cards
        </span>
        <span className="flex h-9 items-center gap-x-2 rounded-md bg-brand px-3.5 text-sm font-medium text-brand-foreground">
          <Sparkles className="h-4 w-4" />
          Generate
        </span>
      </div>
    </Mock>
  );
}

const deckRows = [
  ["Which organelle produces ATP?", "Mitochondria"],
  ["What does a ribosome do?", "Builds proteins"],
  ["What surrounds every cell?", "The cell membrane"],
];

export function DeckListVisual() {
  return (
    <Mock
      label="A list of the cards in a deck. Each row shows the question and answer, with edit and delete actions."
      className="mx-auto flex w-full max-w-[340px] flex-col divide-y overflow-hidden rounded-lg border bg-background"
    >
      {deckRows.map(([question, answer], index) => (
        <div
          key={question}
          className={cn(
            "flex items-start px-3 py-2.5 text-[13px] leading-5",
            index === 1 && "bg-sidebar"
          )}
        >
          <span className="w-1/2 font-medium">{question}</span>
          <span className="mx-3 w-px shrink-0 self-stretch bg-border" />
          <span className="w-1/2 text-muted-foreground">{answer}</span>
          <span
            className={cn(
              "ml-1 flex shrink-0 gap-x-1.5 text-muted-foreground",
              index !== 1 && "invisible"
            )}
          >
            <Pencil className="h-3.5 w-3.5" />
            <Trash className="h-3.5 w-3.5" />
          </span>
        </div>
      ))}
    </Mock>
  );
}

/* ---------------------------------------------------------------------- */
/* Quizzes                                                                 */
/* ---------------------------------------------------------------------- */

function Score({ right, wrong }: { right: number; wrong: number }) {
  return (
    <span className="flex h-7 items-center gap-x-2.5 rounded-md border px-2 text-sm font-medium">
      <span className="flex items-center gap-x-1.5 text-emerald-600 dark:text-emerald-500">
        <CheckCircle className="h-4 w-4" />
        {right}
      </span>
      <span className="h-full w-px bg-border" />
      <span className="flex items-center gap-x-1.5 text-destructive">
        {wrong}
        <XCircle className="h-4 w-4" />
      </span>
    </span>
  );
}

export function QuestionTypesVisual() {
  return (
    <Mock
      label="The five question types: multiple choice, true or false, multiple select, fill in the blank and short answer. A short answer is marked partially correct, with a line of AI feedback."
      className="mx-auto flex w-full max-w-[340px] flex-col gap-y-3"
    >
      <div className="flex flex-wrap gap-1.5">
        {questionTypes.map((type) => (
          <TypeBadge
            key={type.label}
            {...type}
          />
        ))}
      </div>
      <div className="flex flex-col gap-y-2.5 rounded-lg border border-amber-600/40 bg-amber-500/10 p-3.5 text-[13px] leading-5">
        <span className="inline-flex items-center gap-x-1.5 text-sm font-medium text-amber-600 dark:text-amber-500">
          <CircleSlash2 className="h-4 w-4 shrink-0" />
          Partially correct
        </span>
        <div className="flex gap-x-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p>
            Right that something else runs short. Name it: CO₂ or temperature
            becomes the limiting factor.
          </p>
        </div>
      </div>
    </Mock>
  );
}

const attempts = [
  { name: "Attempt 3", right: 7, wrong: 0, when: "2 days ago" },
  { name: "Attempt 2", right: 5, wrong: 2, when: "5 days ago" },
  { name: "Attempt 1", right: 4, wrong: 3, when: "9 days ago" },
];

/** Scores oldest first, as x,y points of the sparkline. */
const trend = [
  [6, 16],
  [66, 13],
  [126, 6],
];

export function AttemptsVisual() {
  return (
    <Mock
      label="A quiz's attempt history: a line rising from 57 percent to 71 percent to 100 percent, above the three attempts with their counts of right and wrong answers."
      className="mx-auto flex w-full max-w-[320px] flex-col divide-y overflow-hidden rounded-lg border bg-background"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <p className="section-label">Score trend</p>
          <p className="text-xl font-semibold tracking-tight">57% → 100%</p>
        </div>
        <svg
          width={132}
          height={36}
          viewBox="0 0 132 36"
          className="shrink-0 overflow-visible"
        >
          <polyline
            points={trend.map((point) => point.join(",")).join(" ")}
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-muted-foreground/70"
          />
          <circle
            cx={126}
            cy={6}
            r={4}
            strokeWidth={2}
            className="fill-brand stroke-background"
          />
        </svg>
      </div>
      {attempts.map(({ name, right, wrong, when }) => (
        <div
          key={name}
          className="space-y-1 px-4 py-2.5"
        >
          <div className="flex items-center justify-between text-sm font-medium">
            {name}
            <Score
              right={right}
              wrong={wrong}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{when}</span>
            <span>{Math.round((right / (right + wrong)) * 100)}%</span>
          </div>
        </div>
      ))}
    </Mock>
  );
}
