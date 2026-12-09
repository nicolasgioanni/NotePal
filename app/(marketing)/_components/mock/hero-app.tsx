"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  ChevronRight,
  File,
  FileText,
  Home,
  Lightbulb,
  MessageCircle,
  MessageCirclePlus,
  Search,
  Plus,
  Star,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ChatPanel,
  DeckView,
  Mock,
  NoteBody,
  QuizView,
  Topbar,
} from "./app-window";
import {
  AnswerActions,
  Chip,
  ComposerPicture,
  Sources,
  UserBubble,
} from "./chat-mock";

/* The hero's product window. The sidebar works like the real one: rows open
   pages, the folder opens and closes, and the Home / Chat tabs swap the list.
   The pages themselves are pictures with made-up content; nothing is fetched
   or saved. */

type View =
  | "home"
  | "chat-test"
  | "chat-big-o"
  | "photosynthesis"
  | "cells"
  | "big-o"
  | "deck"
  | "quiz";

type Open = (view: View) => void;

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60";

/* ---------------------------------------------------------------------- */
/* Sidebar                                                                 */
/* ---------------------------------------------------------------------- */

interface RowProps {
  icon: LucideIcon;
  emoji?: string;
  label: string;
  level?: number;
  active?: boolean;
  onClick: () => void;
  expanded?: boolean;
}

function Row({
  icon: Icon,
  emoji,
  label,
  level = 0,
  active,
  onClick,
  expanded,
}: RowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-active={active}
      aria-current={active ? "page" : undefined}
      aria-expanded={expanded}
      className={cn("nav-row text-left", focusRing)}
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
      {expanded !== undefined &&
        (expanded ? (
          <ChevronDown className="ml-auto !h-3.5 !w-3.5" />
        ) : (
          <ChevronRight className="ml-auto !h-3.5 !w-3.5" />
        ))}
    </button>
  );
}

/** A row that is only there for the likeness. */
function StillRow({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div
      aria-hidden
      className="nav-row pointer-events-none"
    >
      <Icon />
      <span className="truncate">{label}</span>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[30px] items-center px-2">
      <span className="section-label">{children}</span>
    </div>
  );
}

const sidebarTabs = [
  { value: "home", label: "Home", icon: Home },
  { value: "chat", label: "Chat", icon: MessageCircle },
] as const;

type SidebarTab = (typeof sidebarTabs)[number]["value"];

function Sidebar({ view, open }: { view: View; open: Open }) {
  const [tab, setTab] = useState<SidebarTab>("home");
  const [folderOpen, setFolderOpen] = useState(true);

  return (
    <div className="hidden w-[216px] shrink-0 flex-col border-r bg-sidebar p-2 md:flex">
      <div
        aria-hidden
        className="flex h-8 items-center gap-2 px-1.5"
      >
        <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[5px] bg-foreground/10 text-xs font-semibold text-muted-foreground">
          D
        </span>
        <span className="truncate text-sm font-semibold">
          Demo Student&apos;s Notes
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </div>

      <div
        role="group"
        aria-label="Sidebar lists"
        className="mt-1.5 flex gap-1"
      >
        {sidebarTabs.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] aria-pressed:bg-foreground/[0.08] aria-pressed:text-foreground",
              focusRing
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === "home" ? (
        <>
          <div className="mt-2 flex flex-col gap-y-[3px]">
            <StillRow
              icon={Search}
              label="Search"
            />
            <Row
              icon={Home}
              label="Home"
              active={view === "home"}
              onClick={() => open("home")}
            />
            <StillRow
              icon={Plus}
              label="New"
            />
            <Row
              icon={MessageCirclePlus}
              label="New chat"
              onClick={() => open("home")}
            />
          </div>
          <div className="mt-2.5 flex flex-col gap-y-[3px]">
            <SectionLabel>Favorites</SectionLabel>
            <Row
              icon={Zap}
              label="Cell Biology Basics"
              active={view === "deck"}
              onClick={() => open("deck")}
            />
          </div>
          <div className="mt-2.5 flex flex-col gap-y-[3px]">
            <SectionLabel>Documents</SectionLabel>
            <Row
              icon={File}
              emoji="🧬"
              label="Biology 101"
              expanded={folderOpen}
              onClick={() => setFolderOpen(!folderOpen)}
            />
            {folderOpen && (
              <>
                <Row
                  icon={File}
                  emoji="🔬"
                  label="Cell Structure"
                  level={1}
                  active={view === "cells"}
                  onClick={() => open("cells")}
                />
                <Row
                  icon={File}
                  emoji="🌱"
                  label="Photosynthesis"
                  level={1}
                  active={view === "photosynthesis"}
                  onClick={() => open("photosynthesis")}
                />
              </>
            )}
            <Row
              icon={File}
              label="Big-O Notation"
              active={view === "big-o"}
              onClick={() => open("big-o")}
            />
            <Row
              icon={Zap}
              label="Cell Biology Basics"
              active={view === "deck"}
              onClick={() => open("deck")}
            />
            <Row
              icon={WandSparkles}
              label="Photosynthesis Check"
              active={view === "quiz"}
              onClick={() => open("quiz")}
            />
          </div>
        </>
      ) : (
        <>
          <div className="mt-2 flex flex-col gap-y-[3px]">
            <Row
              icon={MessageCirclePlus}
              label="New chat"
              onClick={() => open("home")}
            />
          </div>
          <div className="mt-3 flex flex-col gap-y-[3px]">
            <SectionLabel>Today</SectionLabel>
            <Row
              icon={MessageCircle}
              label="Friday's biology test"
              active={view === "chat-test"}
              onClick={() => open("chat-test")}
            />
          </div>
          <div className="mt-3 flex flex-col gap-y-[3px]">
            <SectionLabel>Previous 7 days</SectionLabel>
            <Row
              icon={MessageCircle}
              label="Big-O in plain words"
              active={view === "chat-big-o"}
              onClick={() => open("chat-big-o")}
            />
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Pages                                                                   */
/* ---------------------------------------------------------------------- */

const suggestions: { icon: LucideIcon; label: string; color: string }[] = [
  { icon: FileText, label: "Summarize a note", color: "text-sky-500" },
  { icon: WandSparkles, label: "Quiz me", color: "text-violet-500" },
  { icon: Zap, label: "Make flashcards", color: "text-amber-500" },
  { icon: Lightbulb, label: "Explain a concept", color: "text-emerald-500" },
];

function HomePage() {
  return (
    <Mock
      label="NotePal's Home page: a message box that says Ask anything, or type @ to mention a note, above the suggestions Summarize a note, Quiz me, Make flashcards and Explain a concept."
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
    >
      <Topbar
        icon={Home}
        title="Home"
      />
      <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-5 px-5 pt-8 sm:pt-12">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border bg-background shadow-card dark:bg-card">
          <Image
            src="/logo-light.svg"
            alt=""
            fill
            className="p-2.5 dark:hidden"
          />
          <Image
            src="/logo-dark.svg"
            alt=""
            fill
            className="hidden p-2.5 dark:block"
          />
        </div>
        <p className="text-center text-2xl font-semibold leading-tight tracking-[-0.01em] sm:text-[28px]">
          Good evening, Demo
        </p>
        <ComposerPicture />
        <div className="flex flex-wrap justify-center gap-2">
          {suggestions.map(({ icon: Icon, label, color }) => (
            <span
              key={label}
              className="flex h-9 items-center gap-2 rounded-full border bg-background px-3.5 text-sm font-medium text-muted-foreground shadow-card dark:bg-card"
            >
              <Icon className={cn("h-4 w-4", color)} />
              {label}
            </span>
          ))}
        </div>
      </div>
    </Mock>
  );
}

const answer = "text-[14.5px] leading-relaxed";

function ChatPage({ view, open }: { view: View; open: Open }) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const test = view === "chat-test";

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <Topbar
        icon={MessageCircle}
        title={test ? "Friday's biology test" : "Big-O in plain words"}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-5 pb-4 pt-4 sm:px-8">
          <UserBubble>
            {test
              ? "What should I revise before Friday's biology test?"
              : "Explain Big-O like I'm new to it."}
          </UserBubble>
          <div className="flex flex-col gap-2">
            <Sources
              label={test ? "Read 2 notes" : "Read 1 note"}
              open={sourcesOpen}
              onToggle={() => setSourcesOpen(!sourcesOpen)}
            >
              {test ? (
                <>
                  <Chip
                    title="Cell Structure"
                    onOpen={() => open("cells")}
                  />
                  <Chip
                    title="Photosynthesis"
                    onOpen={() => open("photosynthesis")}
                  />
                </>
              ) : (
                <Chip
                  title="Big-O Notation"
                  onOpen={() => open("big-o")}
                />
              )}
            </Sources>
            {test ? (
              <div className={answer}>
                <p>Going by your notes, three things are worth another pass:</p>
                <ul className="mt-2 list-disc space-y-2 pl-5">
                  <li>
                    <b className="font-semibold">The two stages.</b>{" "}
                    <Chip
                      title="Photosynthesis"
                      onOpen={() => open("photosynthesis")}
                    />{" "}
                    says where each one happens and what it makes.
                  </li>
                  <li>
                    <b className="font-semibold">Organelles and their jobs.</b>{" "}
                    The list in{" "}
                    <Chip
                      title="Cell Structure"
                      onOpen={() => open("cells")}
                    />{" "}
                    is short enough to learn by heart.
                  </li>
                  <li>
                    <b className="font-semibold">Limiting factors.</b> It is
                    the last question in{" "}
                    <Chip
                      type="quiz"
                      title="Photosynthesis Check"
                      onOpen={() => open("quiz")}
                    />
                    , so take that again.
                  </li>
                </ul>
                <p className="mt-2">
                  Warm up with{" "}
                  <Chip
                    type="deck"
                    title="Cell Biology Basics"
                    onOpen={() => open("deck")}
                  />{" "}
                  first.
                </p>
              </div>
            ) : (
              <div className={answer}>
                <p>
                  Big-O says how the work grows as the input grows. Your{" "}
                  <Chip
                    title="Big-O Notation"
                    onOpen={() => open("big-o")}
                  />{" "}
                  note lists five rates. The two to know first:
                </p>
                <ul className="mt-2 list-disc space-y-2 pl-5">
                  <li>
                    <b className="font-semibold">O(n)</b>: twice the items,
                    twice the work. Reading a list once.
                  </li>
                  <li>
                    <b className="font-semibold">O(log n)</b>: twice the items,
                    one more step. Binary search.
                  </li>
                </ul>
              </div>
            )}
            <AnswerActions />
          </div>
        </div>
      </div>
      {/* Left out on phones, where the answer needs the room. */}
      <div className="mx-auto hidden w-full max-w-[640px] px-8 pb-3 sm:block">
        <ComposerPicture placeholder="Ask a follow-up, or type @ to mention a note" />
      </div>
    </div>
  );
}

function NoteActions() {
  return (
    <>
      <span className="px-1 text-sm">Share</span>
      <Star className="h-4 w-4" />
    </>
  );
}

function PhotosynthesisPage() {
  return (
    <Mock
      label="A note called Photosynthesis open in the editor, with headings, a formula and bullet points. One other note links to it. In the chat panel beside it, NotePal explains the difference between the two stages."
      className="flex min-w-0 flex-1 overflow-hidden"
    >
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          icon={File}
          emoji="🌱"
          title="Photosynthesis"
        >
          <NoteActions />
        </Topbar>
        <NoteBody className="mx-auto w-full max-w-[600px] px-5 pt-5 sm:px-8" />
      </div>
      <ChatPanel className="hidden w-[272px] shrink-0 border-l lg:flex" />
    </Mock>
  );
}

function CellsPage({ open }: { open: Open }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <Topbar
        icon={File}
        emoji="🔬"
        title="Cell Structure"
      >
        <NoteActions />
      </Topbar>
      <div className="mx-auto w-full max-w-[600px] px-5 pt-5 text-[14.5px] leading-6 sm:px-8">
        <p className="text-[30px] font-bold leading-tight tracking-[-0.01em]">
          Cell Structure
        </p>
        <p className="mt-3 text-[19px] font-semibold leading-snug">Organelles</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>
            The <b className="font-semibold">nucleus</b> holds the cell&apos;s
            DNA.
          </li>
          <li>
            <b className="font-semibold">Mitochondria</b> release energy as ATP.
          </li>
          <li>
            <b className="font-semibold">Ribosomes</b> build proteins.
          </li>
          <li>
            <b className="font-semibold">Chloroplasts</b> capture light. More in{" "}
            <button
              type="button"
              onClick={() => open("photosynthesis")}
              aria-label="Open the linked note, Photosynthesis"
              className="inline-flex items-center gap-1 rounded px-0.5 font-medium underline decoration-foreground/25 underline-offset-[3px] outline-none transition-colors hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <span className="emoji text-[14px]">🌱</span>
              Photosynthesis
            </button>
            .
          </li>
        </ul>
        <p className="mt-5 text-[19px] font-semibold leading-snug">
          Plant and animal cells
        </p>
        <p className="mt-1.5">
          Plant cells add three things: a{" "}
          <b className="font-semibold">cell wall</b>, chloroplasts and a large
          central <b className="font-semibold">vacuole</b>.
        </p>
      </div>
    </div>
  );
}

const rates = [
  ["O(1)", "constant", "looking up an array index"],
  ["O(log n)", "logarithmic", "binary search"],
  ["O(n)", "linear", "reading a list once"],
  ["O(n log n)", "linearithmic", "merge sort"],
  ["O(n²)", "quadratic", "comparing every pair"],
];

function BigOPage() {
  return (
    <Mock
      label="A note called Big-O Notation that lists five growth rates, from constant to quadratic, each with an example."
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
    >
      <Topbar
        icon={File}
        title="Big-O Notation"
      >
        <NoteActions />
      </Topbar>
      <div className="mx-auto w-full max-w-[600px] px-5 pt-5 text-[14.5px] leading-6 sm:px-8">
        <p className="text-[30px] font-bold leading-tight tracking-[-0.01em]">
          Big-O Notation
        </p>
        <p className="mt-3">
          Big-O describes how an algorithm&apos;s running time grows as its input
          gets bigger.
        </p>
        <p className="mt-5 text-[19px] font-semibold leading-snug">
          Common growth rates
        </p>
        <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
          {rates.map(([rate, name, example]) => (
            <li key={rate}>
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px] text-destructive">
                {rate}
              </span>{" "}
              <b className="font-semibold">{name}</b>: {example}.
            </li>
          ))}
        </ul>
      </div>
    </Mock>
  );
}

/* ---------------------------------------------------------------------- */
/* Window                                                                  */
/* ---------------------------------------------------------------------- */

/** The switch above the window: the only way around on small screens, where
    the sidebar is hidden as it is in the app. */
const shortcuts: { view: View; label: string; icon: LucideIcon; also: View[] }[] =
  [
    {
      view: "chat-test",
      label: "Chat",
      icon: MessageCircle,
      also: ["chat-big-o", "home"],
    },
    {
      view: "photosynthesis",
      label: "Notes",
      icon: File,
      also: ["cells", "big-o"],
    },
    { view: "deck", label: "Flashcards", icon: Zap, also: [] },
    { view: "quiz", label: "Quizzes", icon: WandSparkles, also: [] },
  ];

export function HeroApp() {
  const [view, setView] = useState<View>("chat-test");

  return (
    <div>
      <div className="flex justify-center">
        <div
          role="group"
          aria-label="Choose which part of NotePal to preview"
          className="flex h-10 items-center gap-0.5 rounded-full border bg-background/90 p-1 shadow-card backdrop-blur"
        >
          {shortcuts.map(({ view: target, label, icon: Icon, also }) => (
            <button
              key={target}
              type="button"
              aria-pressed={view === target || also.includes(view)}
              onClick={() => setView(target)}
              className="flex h-8 items-center gap-x-1.5 rounded-full px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:text-background min-[400px]:px-3.5"
            >
              <Icon className="hidden h-3.5 w-3.5 min-[400px]:block" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="lp-window mt-5 overflow-hidden rounded-xl border bg-background text-left">
        <div
          aria-hidden
          className="flex h-9 items-center gap-x-1.5 border-b bg-sidebar px-3.5"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        </div>
        <div className="flex h-[480px] sm:h-[540px]">
          <Sidebar
            view={view}
            open={setView}
          />
          <div
            key={view}
            className="flex min-w-0 flex-1 duration-200 motion-safe:animate-in motion-safe:fade-in-0"
          >
            {view === "home" && <HomePage />}
            {(view === "chat-test" || view === "chat-big-o") && (
              <ChatPage
                view={view}
                open={setView}
              />
            )}
            {view === "photosynthesis" && <PhotosynthesisPage />}
            {view === "cells" && <CellsPage open={setView} />}
            {view === "big-o" && <BigOPage />}
            {view === "deck" && <DeckView />}
            {view === "quiz" && <QuizView />}
          </div>
        </div>
      </div>
    </div>
  );
}
