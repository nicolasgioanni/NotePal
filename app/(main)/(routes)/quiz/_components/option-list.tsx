"use client";

import { Check, X } from "lucide-react";
import { correctAnswers, optionsFor, questionType } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { Question } from "@/models/types";

interface OptionListProps {
  question: Question;
  /** The options the user has picked. */
  picked: string[];
  /** Show which options are correct (after checking, and in reviews). */
  revealed: boolean;
  /** Leave out for a read-only list. */
  onPick?: (option: string) => void;
  /** Show the number key that picks each option. */
  showKeys?: boolean;
}

/**
 * The options of a multiple choice, true/false or multiple select question:
 * buttons while answering, and a marked-up answer key once revealed.
 */
export const OptionList = ({
  question,
  picked,
  revealed,
  onPick,
  showKeys,
}: OptionListProps) => {
  const multiple = questionType(question) === "multiple_select";
  const correct = new Set(correctAnswers(question));
  const options = optionsFor(question);

  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      className="flex w-full flex-col gap-y-2"
    >
      {options.map((option, index) => {
        const isPicked = picked.includes(option);
        const isCorrect = correct.has(option);
        const state = !revealed
          ? isPicked
            ? "picked"
            : "idle"
          : isCorrect
            ? isPicked || !multiple
              ? "right"
              : "missed"
            : isPicked
              ? "wrong"
              : "idle";

        return (
          <button
            key={option}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={isPicked}
            data-quiz-option
            disabled={revealed || !onPick}
            onClick={() => onPick?.(option)}
            className={cn(
              "flex min-h-11 w-full items-center gap-x-3 rounded-lg border border-input px-4 py-2.5 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transition-none",
              !revealed && onPick && "hover:bg-accent",
              state === "picked" &&
                "border-brand bg-brand/10 ring-1 ring-brand hover:bg-brand/10",
              state === "right" &&
                "border-emerald-600/50 bg-emerald-500/10 ring-1 ring-emerald-600/40",
              state === "missed" && "border-dashed border-emerald-600/60",
              state === "wrong" &&
                "border-destructive/50 bg-destructive/10 ring-1 ring-destructive/40",
              revealed && state === "idle" && "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center border border-input text-white",
                multiple ? "rounded-[4px]" : "rounded-full",
                state === "picked" &&
                  (multiple
                    ? "border-brand bg-brand"
                    : "border-[5px] border-brand"),
                (state === "right" || state === "missed") &&
                  "border-emerald-600 bg-emerald-600",
                state === "wrong" && "border-destructive bg-destructive"
              )}
            >
              {(state === "right" || state === "missed") && (
                <Check className="h-3 w-3" strokeWidth={3} />
              )}
              {state === "wrong" && <X className="h-3 w-3" strokeWidth={3} />}
              {state === "picked" && multiple && (
                <Check className="h-3 w-3" strokeWidth={3} />
              )}
            </span>
            <span className="min-w-0 flex-1 break-words">{option}</span>
            {revealed && (isPicked || state === "missed") && (
              <span className="shrink-0 text-xs text-muted-foreground">
                {isPicked ? "Your answer" : "Correct answer"}
              </span>
            )}
            {!revealed && showKeys && index < 9 && (
              <kbd className="hidden h-5 min-w-5 shrink-0 items-center justify-center rounded border bg-muted px-1 font-sans text-[11px] text-muted-foreground sm:flex">
                {index + 1}
              </kbd>
            )}
          </button>
        );
      })}
    </div>
  );
};
