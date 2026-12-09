"use client";

import { Play, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Flashcard } from "@/models/types";
import { cn } from "@/lib/utils";
import { StackLayers } from "./study/card-stack";

interface DeckOverviewHeroProps {
  flashcards: Flashcard[];
  shuffle: boolean;
  onShuffleChange: (shuffle: boolean) => void;
  onStart: () => void;
  /** While studying, the full-screen deck owns the shared transition name. */
  studying: boolean;
}

/**
 * Top of the deck overview: a small stack showing the first question (never
 * an answer) next to the button that starts a study session.
 */
export function DeckOverviewHero({
  flashcards,
  shuffle,
  onShuffleChange,
  onStart,
  studying,
}: DeckOverviewHeroProps) {
  const count = flashcards.length;

  return (
    <div className="flex flex-col items-center gap-x-8 gap-y-6 rounded-xl border bg-sidebar px-6 pb-6 pt-7 sm:flex-row sm:px-8 sm:py-7">
      <button
        type="button"
        onClick={onStart}
        aria-label="Start studying"
        className="group w-full max-w-[240px] shrink-0 rounded-xl pb-3 outline-none"
        style={studying ? undefined : { viewTransitionName: "flashcard-deck" }}
      >
        <span className="relative block aspect-[3/2] w-full transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none">
          <StackLayers
            count={Math.min(2, count - 1)}
            offset={6}
            className="rounded-xl"
          />
          <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-xl border bg-card p-4 shadow-card transition-colors group-hover:border-foreground/15 group-focus-visible:ring-2 group-focus-visible:ring-ring/60">
            <span className="content line-clamp-4 text-center text-sm font-semibold">
              {flashcards[0].front}
            </span>
          </span>
        </span>
      </button>

      <div className="flex min-w-0 flex-col items-center gap-y-4 sm:items-start">
        <div className="text-center sm:text-left">
          <p className="text-base font-semibold">
            {count} {count === 1 ? "card" : "cards"}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            One card at a time, question first. Mark what you know and repeat
            the rest.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            size="lg"
            onClick={onStart}
            data-gs="study-start"
            className="gap-x-2"
          >
            <Play className="h-4 w-4 fill-current" />
            Start studying
          </Button>
          {count > 1 && (
            <Button
              size="lg"
              variant="outline"
              aria-pressed={shuffle}
              onClick={() => onShuffleChange(!shuffle)}
              className={cn(
                "gap-x-2 bg-background px-4",
                shuffle &&
                  "border-brand/50 bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand"
              )}
            >
              <Shuffle className="h-4 w-4" />
              Shuffle
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
