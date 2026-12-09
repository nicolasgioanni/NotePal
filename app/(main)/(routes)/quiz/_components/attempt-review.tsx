"use client";

import { useState } from "react";
import { missedQuestionIds, scoreOf } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { PracticeQuizResult } from "@/models/types";
import { QuestionReview } from "./question-review";
import { ScoreSummary } from "./score-summary";
import { attemptDate, timeTaken } from "./attempts";

interface AttemptReviewProps {
  /** A finished attempt; everything shown comes from this one record. */
  result: PracticeQuizResult;
  /** Buttons for the summary, e.g. "Retry missed questions". */
  actions?: React.ReactNode;
  /** Shown above the questions, e.g. that the quiz has changed since. */
  notice?: React.ReactNode;
  /** Shown with the "Incorrect" filter, e.g. "Retry these questions". */
  missedActions?: React.ReactNode;
}

/**
 * The full review of one attempt: the score, then every question with the
 * user's answer, the correct one and the explanation.
 */
export const AttemptReview = ({
  result,
  actions,
  notice,
  missedActions,
}: AttemptReviewProps) => {
  const [onlyMissed, setOnlyMissed] = useState(false);
  const score = scoreOf(result);
  const missed = new Set(missedQuestionIds(result));
  const answers = new Map(
    result.userAnswers.map((answer) => [answer.questionId, answer])
  );
  const showMissed = onlyMissed && missed.size > 0;
  const taken = timeTaken(result);

  return (
    <div className="flex flex-col gap-y-8">
      <ScoreSummary
        score={score}
        caption={
          <>
            {attemptDate(result.dateCreated)}
            {taken && ` · took ${taken}`}
            {result.settings?.onlyMissed && " · missed questions only"}
          </>
        }
      >
        {actions}
      </ScoreSummary>

      <section className="flex flex-col gap-y-3">
        {notice}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Review</h2>
          {missed.size > 0 && (
            <div
              role="radiogroup"
              aria-label="Questions to show"
              className="flex items-center gap-x-1"
            >
              {[
                { value: false, label: `All ${score.total}` },
                { value: true, label: `Incorrect ${missed.size}` },
              ].map(({ value, label }) => (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={showMissed === value}
                  onClick={() => setOnlyMissed(value)}
                  className={cn(
                    "h-7 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:ring-2 focus-visible:ring-ring/60",
                    showMissed === value &&
                      "bg-foreground/[0.07] font-medium text-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {showMissed && missedActions && (
          <div className="flex justify-end">{missedActions}</div>
        )}
        {result.questions.map(
          (question, index) =>
            (!showMissed || missed.has(question.id)) && (
              <QuestionReview
                key={question.id}
                question={question}
                answer={answers.get(question.id)}
                number={index + 1}
                explain={
                  result.id
                    ? { quizId: result.quizId, resultId: result.id }
                    : undefined
                }
              />
            )
        )}
      </section>
    </div>
  );
};
