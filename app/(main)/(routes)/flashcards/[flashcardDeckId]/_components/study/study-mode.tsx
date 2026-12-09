"use client";

import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Check, RotateCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordCardsStudied } from "@/db/firebase/activity";
import { dayKey } from "@/lib/study-stats";
import { Flashcard } from "@/models/types";
import { cn } from "@/lib/utils";
import { StackLayers } from "./card-stack";
import { CardFace, StudyCard } from "./study-card";
import { StudySummary } from "./study-summary";
import { Mark, shuffled, useStudySession } from "./use-study-session";

type Move = "next" | "prev" | Mark;

/** The card that just left, kept on screen while it animates away. */
interface Leaving {
  id: number;
  card: Flashcard;
  flipped: boolean;
  move: Move;
  /** Where a swipe let go of it, in px from the center. */
  fromX: number;
}

interface CardMotion {
  /** How the new top card arrives. */
  enter?: "next" | "prev";
  leaving?: Leaving;
}

interface StudyModeProps {
  title: string;
  /** The cards to study, already in session order. */
  cards: Flashcard[];
  /** Reshuffle when the session is restarted. */
  shuffle: boolean;
  onExit: () => void;
}

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border bg-muted px-1 font-sans text-[10px] font-medium leading-none text-muted-foreground">
    {children}
  </kbd>
);

// Keep keyboard focus on the card when a control is clicked with the mouse,
// so Space keeps flipping instead of pressing that button again.
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/**
 * Full-screen study session: one card at a time on top of a stack, flipped
 * with a click or Space, sorted into "got it" and "still learning".
 */
export function StudyMode({ title, cards, shuffle, onExit }: StudyModeProps) {
  const session = useStudySession(cards);
  const { card, index, flipped, finished, marks, dispatch } = session;
  const total = session.cards.length;

  const [motion, setMotion] = useState<CardMotion>({});
  const cardRef = useRef<HTMLButtonElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  const move = (kind: Move, fromX = 0) => {
    if (kind === "prev" ? !finished && index === 0 : finished) return;
    const lastCard = kind !== "prev" && index === total - 1;

    setMotion((current) =>
      finished || lastCard
        ? {}
        : {
            enter: kind === "prev" ? "prev" : "next",
            leaving: {
              id: (current.leaving?.id ?? 0) + 1,
              card,
              flipped,
              move: kind,
              fromX,
            },
          }
    );
    dispatch(
      kind === "next" || kind === "prev"
        ? { type: kind }
        : { type: "mark", mark: kind }
    );
  };

  // Each round's cards are added to today's count for the study stats,
  // once: when the round is finished, or when it is left part-way.
  const recorded = useRef(false);
  const record = (count: number) => {
    if (recorded.current || count === 0) return;
    recorded.current = true;
    recordCardsStudied(dayKey(Date.now()), count).catch((error) =>
      console.error("Recording study activity failed:", error)
    );
  };
  useEffect(() => {
    if (finished) record(total);
  });
  const exit = () => {
    if (!finished) record(index);
    onExit();
  };

  const restart = (nextCards: Flashcard[]) => {
    recorded.current = false;
    setMotion({});
    dispatch({ type: "restart", cards: nextCards });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;

      switch (e.key) {
        case " ":
        case "Enter":
          // On a focused button (the card included) the browser's own
          // click does the right thing.
          if (finished || target.closest("button, a")) return;
          dispatch({ type: "flip" });
          break;
        case "ArrowRight":
          move("next");
          break;
        case "ArrowLeft":
          move("prev");
          break;
        case "1":
          move("known");
          break;
        case "2":
          move("learning");
          break;
        default:
          return;
      }
      e.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Each card is a fresh element, so hand it the focus the last one had
  // (unless the user is tabbing through the buttons below).
  useEffect(() => {
    if (!controlsRef.current?.contains(document.activeElement)) {
      cardRef.current?.focus({ preventScroll: true });
    }
  }, [card?.id, finished]);

  // Closing puts the focus back where it was (the Start button).
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    return () => {
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  const position = finished ? total : index + 1;
  const { leaving } = motion;

  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => !open && exit()}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            cardRef.current?.focus({ preventScroll: true });
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background outline-none"
        >
          <header className="flex h-11 shrink-0 items-center justify-between gap-x-2 px-3">
            <DialogPrimitive.Title className="min-w-0 truncate px-1.5 text-sm text-muted-foreground">
              {title}
            </DialogPrimitive.Title>
            <Button
              variant="ghost"
              size="sm"
              onClick={exit}
              className="shrink-0 gap-x-1.5 px-2 text-muted-foreground hover:text-foreground"
            >
              <span className="[@media(pointer:coarse)]:hidden">
                <Kbd>Esc</Kbd>
              </span>
              <X className="h-4 w-4" />
              <span className="sr-only">Exit study mode</span>
            </Button>
          </header>

          <div
            role="progressbar"
            aria-label="Session progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={position}
            className="h-1 shrink-0 bg-muted"
          >
            <div
              className="h-full rounded-r-full bg-brand transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${(position / total) * 100}%` }}
            />
          </div>

          <main className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-8">
            {finished ? (
              <StudySummary
                total={total}
                knownCount={session.knownCount}
                learningCount={session.learningCount}
                missedCount={session.missedCards.length}
                onStudyMissed={() => restart(session.missedCards)}
                onRestart={() => restart(shuffle ? shuffled(cards) : cards)}
                onExit={exit}
              />
            ) : (
              <div className="flex w-full max-w-2xl flex-col gap-y-4">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="flex w-28 items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    {session.knownCount}
                    <span className="sr-only">got it</span>
                  </span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    <span className="text-foreground">{position}</span> /{" "}
                    {total}
                  </span>
                  <span className="flex w-28 items-center justify-end gap-1.5 text-amber-600 dark:text-amber-400">
                    {session.learningCount}
                    <span className="sr-only">still learning</span>
                    <RotateCw className="h-3 w-3" />
                  </span>
                </div>

                <div
                  className="pb-5"
                  style={{ viewTransitionName: "flashcard-deck" }}
                >
                  <div className="relative aspect-[4/5] max-h-[56dvh] w-full sm:aspect-[3/2]">
                    <StackLayers
                      count={Math.min(2, total - 1 - index)}
                      offset={10}
                      className="rounded-2xl"
                    />
                    {leaving?.move === "prev" && (
                      <LeavingCard
                        key={leaving.id}
                        leaving={leaving}
                        mark={marks[leaving.card.id]}
                        onDone={() => setMotion({ enter: motion.enter })}
                      />
                    )}
                    <StudyCard
                      key={card.id}
                      ref={cardRef}
                      card={card}
                      flipped={flipped}
                      mark={marks[card.id]}
                      enter={motion.enter}
                      onFlip={() => dispatch({ type: "flip" })}
                      onSwipe={move}
                    />
                    {leaving && leaving.move !== "prev" && (
                      <LeavingCard
                        key={leaving.id}
                        leaving={leaving}
                        mark={marks[leaving.card.id]}
                        onDone={() => setMotion({ enter: motion.enter })}
                      />
                    )}
                  </div>
                </div>

                <div
                  ref={controlsRef}
                  className="flex items-center gap-x-2"
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Previous card"
                    disabled={index === 0}
                    onMouseDown={keepFocus}
                    onClick={() => move("prev")}
                    className="h-11 w-11 shrink-0 text-muted-foreground"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onMouseDown={keepFocus}
                    onClick={() => move("known")}
                    className="h-11 min-w-0 flex-1 gap-x-2 border-emerald-600/30 px-2 text-emerald-700 hover:bg-emerald-600/10 hover:text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-400 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-400"
                  >
                    <Check className="h-4 w-4 shrink-0" />
                    <span className="truncate">Got it</span>
                    <span className="[@media(pointer:coarse)]:hidden">
                      <Kbd>1</Kbd>
                    </span>
                  </Button>
                  <Button
                    variant="outline"
                    onMouseDown={keepFocus}
                    onClick={() => move("learning")}
                    className="h-11 min-w-0 flex-1 gap-x-2 border-amber-600/30 px-2 text-amber-700 hover:bg-amber-600/10 hover:text-amber-700 dark:border-amber-400/25 dark:text-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-amber-400"
                  >
                    <RotateCw className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Still learning</span>
                    <span className="[@media(pointer:coarse)]:hidden">
                      <Kbd>2</Kbd>
                    </span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={
                      index === total - 1 ? "Finish session" : "Next card"
                    }
                    onMouseDown={keepFocus}
                    onClick={() => move("next")}
                    className="h-11 w-11 shrink-0 text-muted-foreground"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </main>

          <footer
            className={cn(
              "flex h-10 shrink-0 items-center justify-center text-xs text-muted-foreground",
              finished && "invisible"
            )}
          >
            <span className="hidden [@media(pointer:coarse)]:inline">
              Tap to flip · swipe to move
            </span>
            <span className="flex items-center gap-x-4 [@media(pointer:coarse)]:hidden">
              <span className="flex items-center gap-x-1.5">
                <Kbd>Space</Kbd> flip
              </span>
              <span className="flex items-center gap-x-1.5">
                <Kbd>←</Kbd>
                <Kbd>→</Kbd> previous / next
              </span>
              <span className="flex items-center gap-x-1.5 max-sm:hidden">
                <Kbd>1</Kbd> got it
              </span>
              <span className="flex items-center gap-x-1.5 max-sm:hidden">
                <Kbd>2</Kbd> still learning
              </span>
            </span>
          </footer>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

interface LeavingCardProps {
  leaving: Leaving;
  mark?: Mark;
  onDone: () => void;
}

/** A still copy of the card that just left, animating off the deck. */
function LeavingCard({ leaving, mark, onDone }: LeavingCardProps) {
  const { card, flipped, move, fromX } = leaving;

  return (
    <div
      aria-hidden
      onAnimationEnd={onDone}
      className={cn("pointer-events-none absolute inset-0", `fc-leave-${move}`)}
      style={{ "--fc-from-x": `${fromX}px` } as React.CSSProperties}
    >
      <CardFace
        side={flipped ? "back" : "front"}
        text={flipped ? card.back : card.front}
        mark={mark}
        className={cn(
          move === "known" && "border-emerald-500/60",
          move === "learning" && "border-amber-500/60"
        )}
      />
    </div>
  );
}
