"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Shuffle } from "lucide-react";
import { StackLayers } from "@/app/(main)/(routes)/flashcards/[flashcardDeckId]/_components/study/card-stack";
import { StudyCard } from "@/app/(main)/(routes)/flashcards/[flashcardDeckId]/_components/study/study-card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { shuffle } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { Flashcard } from "@/models/types";
import "@/app/(main)/(routes)/flashcards/[flashcardDeckId]/study.css";

interface DeckViewProps {
  cards: Flashcard[];
}

/**
 * A published deck: one card at a time that flips between question and
 * answer, then the list of every card. Everything stays in the browser.
 */
export function DeckView({ cards }: DeckViewProps) {
  // The cards in study order; a new array when they are shuffled.
  const [order, setOrder] = useState(cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [enter, setEnter] = useState<"next" | "prev">();
  const [showAnswers, setShowAnswers] = useState(false);

  const shuffled = order !== cards;
  const card = order[index];

  const go = (direction: "next" | "prev") => {
    const target = index + (direction === "next" ? 1 : -1);
    if (target < 0 || target >= order.length) return;
    setIndex(target);
    setFlipped(false);
    setEnter(direction);
  };

  const toggleShuffle = () => {
    setOrder(shuffled ? cards : shuffle(cards));
    setIndex(0);
    setFlipped(false);
    setEnter(undefined);
  };

  // Keyboard: arrows move between cards, Space flips. Re-attached every
  // render so it always sees the current card.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowRight") go("next");
      else if (event.key === "ArrowLeft") go("prev");
      else if (
        event.key === " " &&
        !(event.target as HTMLElement).closest("button, a, input")
      ) {
        event.preventDefault();
        setFlipped((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!card) {
    return <p className="text-muted-foreground">This deck has no cards yet.</p>;
  }

  return (
    <div className="flex flex-col gap-y-10">
      <section
        aria-label="Study"
        className="flex flex-col items-center gap-y-5 overflow-hidden rounded-xl border bg-sidebar px-4 pb-5 pt-6 sm:px-8 sm:pt-8"
      >
        <div className="relative aspect-[4/3] w-full max-w-xl sm:aspect-[3/2]">
          <StackLayers
            count={Math.min(2, order.length - index - 1)}
            offset={6}
            className="rounded-2xl"
          />
          <StudyCard
            key={card.id}
            card={card}
            flipped={flipped}
            enter={enter}
            onFlip={() => setFlipped(!flipped)}
            onSwipe={go}
          />
        </div>

        <div className="mt-2 flex w-full max-w-xl items-center justify-between gap-x-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous card"
            disabled={index === 0}
            onClick={() => go("prev")}
            className="bg-background"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex flex-col items-center gap-y-0.5 text-center">
            <p
              aria-live="polite"
              className="text-sm font-medium tabular-nums"
            >
              {index + 1} of {order.length}
            </p>
            <p className="text-xs text-muted-foreground">
              Select the card to see its {flipped ? "question" : "answer"}.
            </p>
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next card"
            disabled={index === order.length - 1}
            onClick={() => go("next")}
            className="bg-background"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {cards.length > 1 && (
          <Button
            variant="outline"
            size="sm"
            aria-pressed={shuffled}
            onClick={toggleShuffle}
            className={cn(
              "gap-x-1.5 bg-background",
              shuffled &&
                "border-brand/50 bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand"
            )}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle
          </Button>
        )}
      </section>

      <section className="flex flex-col gap-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-baseline gap-x-2 text-sm font-semibold">
            All cards
            <span className="text-xs font-normal text-muted-foreground">
              {cards.length}
            </span>
          </h2>
          <Button
            variant="ghost"
            size="hug"
            aria-pressed={showAnswers}
            onClick={() => setShowAnswers(!showAnswers)}
            className="h-6 gap-x-1.5 px-1.5 text-xs text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
          >
            {showAnswers ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            {showAnswers ? "Hide answers" : "Show answers"}
          </Button>
        </div>
        <div className="flex flex-col divide-y overflow-hidden rounded-lg border">
          {cards.map((item) => (
            <div
              key={item.id}
              className="flex px-4 py-3"
            >
              <h3 className="content w-1/2 whitespace-pre-wrap text-sm font-medium">
                {item.front}
              </h3>
              <Separator
                orientation="vertical"
                className="mx-4 h-auto"
              />
              <p
                aria-hidden={!showAnswers}
                className={cn(
                  "content w-1/2 whitespace-pre-wrap text-sm text-muted-foreground transition-[filter] duration-200 motion-reduce:transition-none",
                  !showAnswers && "select-none blur-[5px]"
                )}
              >
                {item.back}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
