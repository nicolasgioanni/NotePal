"use client";

import Link from "next/link";
import { CheckCircle, Trash2, Trophy, XCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { scoreOf } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { PracticeQuizResult } from "@/models/types";
import { attemptDate, timeTaken } from "./attempts";
import { timeAgo } from "./time-ago";

interface AttemptListProps {
  quizId: string;
  /** Finished attempts, newest first. */
  results: PracticeQuizResult[];
  /** The attempt being shown, if the list sits next to a review. */
  selectedId?: string;
  /** The attempt to mark as the best one. */
  bestId?: string;
  /** Shows a delete button on each row. */
  onDelete?: (result: PracticeQuizResult) => void;
}

/**
 * The history of attempts at a quiz: when, how long it took and the score.
 * Each row opens the review of that attempt.
 */
export const AttemptList = ({
  quizId,
  results,
  selectedId,
  bestId,
  onDelete,
}: AttemptListProps) => (
  <ul className="flex flex-col divide-y overflow-hidden rounded-lg border">
    {results.map((result, index) => {
      const score = scoreOf(result);
      const taken = timeTaken(result);
      return (
        <li
          key={result.id}
          className={cn(
            "group relative flex items-center justify-between gap-x-3 px-4 py-3 transition-colors focus-within:bg-sidebar hover:bg-sidebar",
            result.id === selectedId && "bg-sidebar"
          )}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
              {/* The link covers the whole row. */}
              <Link
                href={`/quiz/results/${quizId}/${result.id}`}
                aria-current={result.id === selectedId ? "page" : undefined}
                className="outline-none after:absolute after:inset-0"
              >
                Attempt {results.length - index}
              </Link>
              {result.id === bestId && (
                <span className="inline-flex items-center gap-x-1 rounded bg-brand/10 px-1.5 py-0.5 text-xs font-medium text-brand">
                  <Trophy className="h-3 w-3" />
                  Best
                </span>
              )}
              {result.settings?.onlyMissed && (
                <span className="font-normal text-muted-foreground">
                  missed questions
                </span>
              )}
            </div>
            <div
              className="text-xs text-muted-foreground"
              title={timeAgo(result.dateCreated)}
            >
              {attemptDate(result.dateCreated)}
              {taken && ` · took ${taken}`}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-x-3">
            <span className="text-sm font-medium tabular-nums">
              {score.percent}%
            </span>
            <div className="flex h-7 items-center gap-x-2.5 rounded-md border px-2 text-sm font-medium max-sm:hidden">
              <div className="flex items-center gap-x-1.5 text-emerald-600 dark:text-emerald-500">
                <CheckCircle className="h-4 w-4" />
                {score.correct}
              </div>
              <Separator orientation="vertical" />
              <div className="flex items-center gap-x-1.5 text-destructive">
                {score.total - score.correct}
                <XCircle className="h-4 w-4" />
              </div>
            </div>
            {onDelete && (
              <button
                type="button"
                aria-label={`Delete attempt ${results.length - index}`}
                title="Delete attempt"
                onClick={() => onDelete(result)}
                className="relative z-[1] -mr-1.5 flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 outline-none transition-colors hover:bg-foreground/[0.07] hover:text-destructive focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/60 group-hover:opacity-100 max-md:opacity-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </li>
      );
    })}
  </ul>
);
