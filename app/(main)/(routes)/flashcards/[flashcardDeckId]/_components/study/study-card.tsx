"use client";

import { useRef, useState } from "react";
import { Check, RotateCw } from "lucide-react";
import { Flashcard } from "@/models/types";
import { cn } from "@/lib/utils";
import { Mark } from "./use-study-session";

const SWIPE_THRESHOLD = 80;

export const cardSurface =
  "rounded-2xl border bg-card shadow-[0_1px_2px_rgba(15,15,15,0.05),0_16px_40px_-16px_rgba(15,15,15,0.22)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),0_16px_40px_-16px_rgba(0,0,0,0.7)]";

interface CardFaceProps {
  side: "front" | "back";
  text: string;
  mark?: Mark;
  className?: string;
  hidden?: boolean;
}

/** One side of a card: a small label, the text, and the mark it was given. */
export function CardFace({ side, text, mark, className, hidden }: CardFaceProps) {
  return (
    <span
      aria-hidden={hidden}
      className={cn(
        "absolute inset-0 flex flex-col text-left",
        cardSurface,
        className
      )}
    >
      <span className="flex h-11 shrink-0 items-center justify-between px-5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {side === "front" ? "Question" : "Answer"}
        {mark === "known" && (
          <span className="flex items-center gap-1 normal-case tracking-normal text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" /> Got it
          </span>
        )}
        {mark === "learning" && (
          <span className="flex items-center gap-1 normal-case tracking-normal text-amber-600 dark:text-amber-400">
            <RotateCw className="h-3 w-3" /> Still learning
          </span>
        )}
      </span>
      <span className="flex min-h-0 flex-1 overflow-y-auto px-6 pb-11 sm:px-10">
        <span
          className={cn(
            "content m-auto whitespace-pre-wrap text-center",
            side === "front"
              ? "text-xl font-semibold sm:text-2xl md:text-3xl"
              : "text-lg font-medium sm:text-xl md:text-2xl"
          )}
        >
          {text}
        </span>
      </span>
    </span>
  );
}

interface StudyCardProps {
  ref?: React.Ref<HTMLButtonElement>;
  card: Flashcard;
  flipped: boolean;
  mark?: Mark;
  /** How the card arrives: off the stack, or back from the left. */
  enter?: "next" | "prev";
  onFlip: () => void;
  /** Called when a touch swipe passes the threshold; `dx` is where it ended. */
  onSwipe: (direction: "next" | "prev", dx: number) => void;
}

/** The top card of the deck: click to flip, swipe to move on touch screens. */
export function StudyCard({
  ref,
  card,
  flipped,
  mark,
  enter,
  onFlip,
  onSwipe,
}: StudyCardProps) {
  const [dragX, setDragX] = useState<number | null>(null);
  const drag = useRef({ startX: 0, moved: false });

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current.moved = false;
    if (e.pointerType === "mouse") return;
    drag.current.startX = e.clientX;
    setDragX(0);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (dragX === null) return;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 8) drag.current.moved = true;
    setDragX(dx);
  };

  const onPointerEnd = () => {
    if (dragX === null) return;
    setDragX(null);
    if (Math.abs(dragX) > SWIPE_THRESHOLD) {
      onSwipe(dragX < 0 ? "next" : "prev", dragX);
    }
  };

  return (
    <div
      className={cn(
        "absolute inset-0",
        dragX === null &&
          "transition-transform duration-200 motion-reduce:transition-none"
      )}
      style={
        dragX
          ? { transform: `translateX(${dragX}px) rotate(${dragX / 40}deg)` }
          : undefined
      }
    >
      <button
        ref={ref}
        type="button"
        aria-label={`${flipped ? "Answer" : "Question"}: ${
          flipped ? card.back : card.front
        } (press to flip)`}
        data-flipped={flipped}
        onClick={() => {
          // A swipe ends with a click on the card; don't flip for it.
          if (!drag.current.moved) onFlip();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className={cn(
          "fc-card group block h-full w-full cursor-pointer touch-pan-y rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          enter && `fc-enter-${enter}`
        )}
      >
        <span className="fc-card-inner relative block h-full w-full">
          <CardFace
            side="front"
            text={card.front}
            mark={mark}
            hidden={flipped}
            className="fc-face transition-colors group-hover:border-foreground/15"
          />
          <CardFace
            side="back"
            text={card.back}
            mark={mark}
            hidden={!flipped}
            className="fc-face fc-face-back transition-colors group-hover:border-foreground/15"
          />
        </span>
      </button>
    </div>
  );
}
