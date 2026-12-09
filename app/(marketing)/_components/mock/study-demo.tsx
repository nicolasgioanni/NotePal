"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { StackLayers } from "./app-window";

/* A four-card study session you can actually work through: flip the card,
   mark it, and get the summary at the end. Same wording as study mode in the
   app; nothing is saved. */

const cards = [
  ["Which organelle produces ATP?", "Mitochondria"],
  ["What do ribosomes make?", "Proteins"],
  ["Where is a eukaryotic cell's DNA kept?", "In the nucleus"],
  ["Do prokaryotes have a nucleus?", "No, their DNA is in the nucleoid"],
];

type Mark = "known" | "learning";

const control =
  "flex h-11 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-40";

function Face({ side, text }: { side: "Question" | "Answer"; text: string }) {
  return (
    <span
      className={cn(
        "lp-flip-face absolute inset-0 flex flex-col rounded-xl border bg-card text-left shadow-card transition-colors group-hover:border-foreground/15",
        side === "Answer" && "lp-flip-back"
      )}
    >
      <span className="flex h-10 shrink-0 items-center px-5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {side}
      </span>
      <span
        className={cn(
          "m-auto px-6 pb-8 text-center",
          side === "Question"
            ? "text-lg font-semibold sm:text-2xl"
            : "text-base font-medium sm:text-xl"
        )}
      >
        {text}
      </span>
    </span>
  );
}

export function StudyDemo() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState<Record<number, Mark>>({});

  const total = cards.length;
  const finished = index === total;
  const count = (mark: Mark) =>
    Object.values(marks).filter((value) => value === mark).length;
  const known = count("known");
  const learning = count("learning");

  const go = (next: number) => {
    setIndex(next);
    setFlipped(false);
  };
  const mark = (value: Mark) => {
    setMarks({ ...marks, [index]: value });
    go(index + 1);
  };
  const restart = () => {
    setMarks({});
    go(0);
  };

  return (
    <div className="mx-auto flex h-[400px] w-full max-w-[520px] flex-col sm:h-[430px]">
      <div
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(index + 1, total)}
        className="h-1 shrink-0 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${(Math.min(index + 1, total) / total) * 100}%` }}
        />
      </div>

      {finished ? (
        <div
          role="status"
          className="m-auto flex w-full max-w-[320px] flex-col items-center text-center"
        >
          <p className="section-label">Round complete</p>
          <p className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.01em]">
            {known === total
              ? `You knew all ${total}`
              : `You knew ${known} of ${total}`}
          </p>
          <div className="mt-5 flex h-2 w-full gap-x-0.5 overflow-hidden rounded-full bg-foreground/15">
            {known > 0 && (
              <div
                className="bg-emerald-500"
                style={{ flexGrow: known }}
              />
            )}
            {learning > 0 && (
              <div
                className="bg-amber-500"
                style={{ flexGrow: learning }}
              />
            )}
            {total - known - learning > 0 && (
              <div style={{ flexGrow: total - known - learning }} />
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Got it <span className="text-foreground">{known}</span> · Still
            learning <span className="text-foreground">{learning}</span>
            {total - known - learning > 0 && (
              <>
                {" "}
                · Skipped{" "}
                <span className="text-foreground">
                  {total - known - learning}
                </span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={restart}
            className={cn(
              control,
              "mt-6 w-full border border-input bg-background text-sm font-medium hover:bg-accent"
            )}
          >
            Restart
          </button>
        </div>
      ) : (
        <>
          <div className="mt-3 flex items-center justify-between text-xs font-medium">
            <span className="flex w-20 items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {known}
              <span className="sr-only">got it</span>
            </span>
            <span className="text-sm tabular-nums text-muted-foreground">
              <span className="text-foreground">{index + 1}</span> / {total}
            </span>
            <span className="flex w-20 items-center justify-end gap-1.5 text-amber-600 dark:text-amber-400">
              {learning}
              <span className="sr-only">still learning</span>
              <RotateCw className="h-3 w-3" />
            </span>
          </div>

          <div className="relative mb-5 mt-3 min-h-0 flex-1">
            {index < total - 1 && <StackLayers offset={8} />}
            <button
              key={index}
              type="button"
              data-flipped={flipped}
              onClick={() => setFlipped(!flipped)}
              aria-label={`${flipped ? "Answer" : "Question"}: ${
                cards[index][flipped ? 1 : 0]
              } (press to flip)`}
              className="lp-flip group absolute inset-0 block w-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <span className="lp-flip-inner relative block h-full w-full">
                <Face
                  side="Question"
                  text={cards[index][0]}
                />
                <Face
                  side="Answer"
                  text={cards[index][1]}
                />
              </span>
            </button>
          </div>

          <div className="flex items-center gap-x-2">
            <button
              type="button"
              aria-label="Previous card"
              disabled={index === 0}
              onClick={() => go(index - 1)}
              className={cn(
                control,
                "w-9 shrink-0 text-muted-foreground hover:bg-foreground/[0.07] sm:w-11"
              )}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => mark("known")}
              className={cn(
                control,
                "min-w-0 flex-1 gap-x-2 border border-emerald-600/30 bg-background px-2 text-sm font-medium text-emerald-700 hover:bg-emerald-600/10 dark:border-emerald-400/25 dark:text-emerald-400"
              )}
            >
              <Check className="hidden h-4 w-4 shrink-0 min-[420px]:block" />
              <span className="truncate">Got it</span>
            </button>
            <button
              type="button"
              onClick={() => mark("learning")}
              className={cn(
                control,
                "min-w-0 flex-1 gap-x-2 border border-amber-600/30 bg-background px-2 text-sm font-medium text-amber-700 hover:bg-amber-600/10 dark:border-amber-400/25 dark:text-amber-400"
              )}
            >
              <RotateCw className="hidden h-3.5 w-3.5 shrink-0 min-[420px]:block" />
              <span className="truncate">Still learning</span>
            </button>
            <button
              type="button"
              aria-label={index === total - 1 ? "Finish session" : "Next card"}
              onClick={() => go(index + 1)}
              className={cn(
                control,
                "w-9 shrink-0 text-muted-foreground hover:bg-foreground/[0.07] sm:w-11"
              )}
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
