"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  CircleDot,
  Lightbulb,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TypeBadge } from "./app-window";

/* One quiz question you can answer: pick an option, check it, and read the
   explanation. Same look and wording as practice mode in the app. */

const question = {
  text: "Which molecules carry energy from the light reactions to the Calvin cycle?",
  options: ["Glucose and oxygen", "ATP and NADPH", "DNA and RNA", "CO₂ and water"],
  answer: "ATP and NADPH",
  explanation:
    "The light reactions store energy in ATP and NADPH, which the Calvin cycle spends to turn CO₂ into sugar.",
};

export function QuizDemo() {
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = picked === question.answer;

  return (
    <div className="lp-window mx-auto flex min-h-[620px] w-full max-w-[560px] flex-col rounded-xl border bg-background p-5 sm:min-h-[572px] sm:p-7">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span>Question 6 of 7</span>
        <TypeBadge
          icon={CircleDot}
          label="Multiple choice"
        />
      </div>
      <p className="mt-3 text-lg font-semibold leading-snug sm:text-xl">
        {question.text}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">Choose one answer.</p>

      <div
        role="radiogroup"
        aria-label="Answers"
        className="mt-5 flex flex-col gap-y-2"
      >
        {question.options.map((option) => {
          const isPicked = option === picked;
          const right = checked && option === question.answer;
          const wrong = checked && isPicked && !right;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={isPicked}
              disabled={checked}
              onClick={() => setPicked(option)}
              className={cn(
                "flex min-h-11 w-full items-center gap-x-3 rounded-lg border border-input px-4 py-2.5 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transition-none",
                !checked && "hover:bg-accent",
                !checked &&
                  isPicked &&
                  "border-brand bg-brand/10 ring-1 ring-brand hover:bg-brand/10",
                right &&
                  "border-emerald-600/50 bg-emerald-500/10 ring-1 ring-emerald-600/40",
                wrong &&
                  "border-destructive/50 bg-destructive/10 ring-1 ring-destructive/40",
                checked && !right && !wrong && "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-input text-white",
                  !checked && isPicked && "border-[5px] border-brand",
                  right && "border-emerald-600 bg-emerald-600",
                  wrong && "border-destructive bg-destructive"
                )}
              >
                {right && (
                  <Check
                    className="h-3 w-3"
                    strokeWidth={3}
                  />
                )}
                {wrong && (
                  <X
                    className="h-3 w-3"
                    strokeWidth={3}
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">{option}</span>
              {checked && (isPicked || right) && (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {isPicked ? "Your answer" : "Correct answer"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Always in the page, so the answer is announced when it arrives. */}
      <div
        role="status"
        className="mt-4"
      >
        {checked && (
          <div
            className={cn(
              "flex flex-col gap-y-2.5 rounded-lg border p-4 text-sm",
              correct
                ? "border-emerald-600/40 bg-emerald-500/10"
                : "border-destructive/40 bg-destructive/10"
            )}
          >
            <span
              className={cn(
                "inline-flex items-center gap-x-1.5 font-medium",
                correct
                  ? "text-emerald-600 dark:text-emerald-500"
                  : "text-destructive"
              )}
            >
              {correct ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              {correct ? "Correct" : "Incorrect"}
            </span>
            <div className="flex gap-x-2">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <p className="text-foreground/90">{question.explanation}</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto flex justify-end pt-4">
        {checked ? (
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              setChecked(false);
            }}
            className="flex h-9 min-w-[104px] items-center justify-center gap-x-2 rounded-md border border-input bg-background px-3.5 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try again
          </button>
        ) : (
          <button
            type="button"
            disabled={!picked}
            onClick={() => setChecked(true)}
            className="flex h-9 min-w-[104px] items-center justify-center rounded-md bg-brand px-3.5 text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"
          >
            Check
          </button>
        )}
      </div>
    </div>
  );
}
