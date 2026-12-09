"use client";

import { useState } from "react";
import { scoreOf } from "@/lib/quiz";
import { PracticeQuizResult } from "@/models/types";
import { AttemptList } from "./attempt-list";
import { attemptDate, bestAttempt, rankedAttempts } from "./attempts";
import { DeleteAttemptDialog } from "./delete-attempt-dialog";
import { ScoreTrend } from "./score-trend";

interface AttemptHistoryProps {
  quizId: string;
  /** Finished attempts, newest first. */
  results: PracticeQuizResult[];
  /** The attempt being shown, if the history sits next to a review. */
  selectedId?: string;
  onDeleted?: (result: PracticeQuizResult) => void;
}

/**
 * Every attempt at a quiz with the score trend above the list, the best
 * attempt marked, and a way to delete one.
 */
export const AttemptHistory = ({
  quizId,
  results,
  selectedId,
  onDeleted,
}: AttemptHistoryProps) => {
  const [deleting, setDeleting] = useState<PracticeQuizResult>();
  const best = bestAttempt(results);
  const trend = rankedAttempts(results)
    .map((result) => {
      const { percent } = scoreOf(result);
      return {
        id: result.id!,
        percent,
        label: `${percent}% · ${attemptDate(result.dateCreated)}`,
      };
    })
    .reverse();
  const change =
    trend.length > 1
      ? trend[trend.length - 1].percent - trend[trend.length - 2].percent
      : undefined;

  return (
    <section className="flex flex-col gap-y-3">
      <div className="flex min-h-9 items-center justify-between gap-x-4">
        <h2 className="flex items-baseline gap-x-2 text-sm font-semibold">
          Attempts
          <span className="text-xs font-normal text-muted-foreground">
            {results.length}
          </span>
        </h2>
        {trend.length > 1 && (
          <div className="flex items-center gap-x-3">
            <div className="text-right text-xs text-muted-foreground">
              <div>Score trend</div>
              {change !== undefined && (
                <div className="tabular-nums">
                  {change === 0
                    ? "Same as last time"
                    : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} pts`}
                </div>
              )}
            </div>
            <ScoreTrend
              points={trend}
              bestId={best?.id}
            />
          </div>
        )}
      </div>
      <AttemptList
        quizId={quizId}
        results={results}
        selectedId={selectedId}
        bestId={results.length > 1 ? best?.id : undefined}
        onDelete={setDeleting}
      />
      <DeleteAttemptDialog
        result={deleting}
        onClose={() => setDeleting(undefined)}
        onDeleted={onDeleted}
      />
    </section>
  );
};
