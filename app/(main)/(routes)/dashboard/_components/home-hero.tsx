"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  FilePenLine,
  FileText,
  Lightbulb,
  WandSparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useComposerFocus } from "@/hooks/use-composer-focus";
import { cn } from "@/lib/utils";
import type { MessageSkill } from "@/lib/skills";
import type { ChatSource } from "@/models/types";
import { AiMark } from "../../ai/_components/ai-mark";
import { Composer, type ComposerHandle } from "../../ai/_components/composer";

type Suggestion = {
  label: string;
  icon: LucideIcon;
  /** Tailwind colour for the icon, as on Notion's chips. */
  color: string;
  prompt: string;
  /** "send" asks right away; the others put the prompt in the box first. */
  action: "send" | "fill" | "pick-note";
};

const suggestions: Suggestion[] = [
  {
    label: "Summarize a note",
    icon: FileText,
    color: "text-sky-500",
    prompt: "Summarize this note and list the key takeaways.",
    action: "pick-note",
  },
  {
    label: "Quiz me",
    icon: WandSparkles,
    color: "text-violet-500",
    prompt:
      "Quiz me on my notes. Ask five questions, one at a time, and tell me whether each answer is right.",
    action: "send",
  },
  {
    label: "Make flashcards",
    icon: Zap,
    color: "text-amber-500",
    prompt: "Write flashcards (question and answer) for this note.",
    action: "pick-note",
  },
  {
    label: "Edit a note",
    icon: FilePenLine,
    color: "text-rose-500",
    prompt:
      "Edit this note to make it easier to read: shorten long sentences and fix any mistakes.",
    action: "pick-note",
  },
  {
    label: "Explain a concept",
    icon: Lightbulb,
    color: "text-emerald-500",
    prompt: "Explain this concept using my notes: ",
    action: "fill",
  },
];

const noop = () => () => {};

/** "Good evening" by the clock in the browser, which the server can't know. */
const timeOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

interface HomeHeroProps {
  firstName?: string;
  /** A message was sent; `composerBox` is where the message box is. */
  onStart: (
    content: string,
    attachments: ChatSource[],
    composerBox: DOMRect | null,
    skill?: MessageSkill
  ) => void;
  /** Keeps the message box's place but doesn't draw it. */
  composerHidden?: boolean;
}

/** The top of Home: a greeting, the AI message box and some ideas. */
export const HomeHero = ({
  firstName,
  onStart,
  composerHidden,
}: HomeHeroProps) => {
  const composer = useRef<ComposerHandle>(null);
  const composerBox = useRef<HTMLDivElement>(null);
  // Null in the server's HTML, so hydration can't disagree about the hour.
  const salutation = useSyncExternalStore(noop, timeOfDay, () => null);
  // Opening Home puts the caret in the box, except on touch screens, where
  // that would cover half the page with the keyboard.
  const [autoFocus] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches
  );

  // "New chat" or "Home" pressed while Home is already open.
  const focusRequests = useComposerFocus((state) => state.requests);
  const seenRequests = useRef(focusRequests);
  useEffect(() => {
    if (focusRequests === seenRequests.current) return;
    seenRequests.current = focusRequests;
    // After the menu or dialog that asked has handed focus back.
    const timer = setTimeout(() => composer.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [focusRequests]);

  const startChat = (
    content: string,
    attachments: ChatSource[] = [],
    skill?: MessageSkill
  ) =>
    onStart(
      content,
      attachments,
      composerBox.current?.getBoundingClientRect() ?? null,
      skill
    );

  return (
    <section className="flex flex-col items-center gap-5 pt-8 sm:gap-6 sm:pt-[9vh]">
      <AiMark />
      <h1 className="min-h-[1.25em] text-center text-2xl font-semibold leading-tight tracking-[-0.01em] sm:text-[28px]">
        {salutation &&
          (firstName
            ? `${salutation}, ${firstName}`
            : "How can I help you study today?")}
      </h1>
      <div
        ref={composerBox}
        data-gs="home-composer"
        className={cn("w-full", composerHidden && "invisible")}
      >
        <Composer
          ref={composer}
          onSend={startChat}
          placeholder="Ask anything, or type @ to mention a note"
          autoFocus={autoFocus}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {suggestions.map(({ label, icon: Icon, color, prompt, action }) => (
          <button
            key={label}
            type="button"
            onClick={() =>
              action === "send"
                ? startChat(prompt)
                : composer.current?.fill(prompt, {
                    pickNote: action === "pick-note",
                  })
            }
            className="flex h-9 items-center gap-2 rounded-full border bg-background px-3.5 text-sm font-medium text-muted-foreground shadow-card transition-colors hover:bg-accent hover:text-foreground dark:bg-card"
          >
            <Icon className={`h-4 w-4 ${color}`} />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
};
