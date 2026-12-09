import { type QuizScore } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { GRADES } from "./grade";

interface ScoreSummaryProps {
  score: QuizScore;
  /** Line under the score, e.g. when the attempt was made. */
  caption?: React.ReactNode;
  /** Buttons shown on the right (below on small screens). */
  children?: React.ReactNode;
}

const message = (percent: number) =>
  percent === 100
    ? "Perfect score!"
    : percent >= 80
      ? "Great work"
      : percent >= 50
        ? "Good effort"
        : "Keep practising";

/** The headline of an attempt: the score, a bar of right/partial/wrong. */
export const ScoreSummary = ({ score, caption, children }: ScoreSummaryProps) => {
  const parts = (["correct", "partial", "incorrect"] as const).filter(
    (grade) => score[grade] > 0
  );

  return (
    <section className="flex flex-col gap-y-5 rounded-lg border p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="section-label">{message(score.percent)}</div>
          <div className="mt-1 flex items-baseline gap-x-3">
            <span className="text-5xl font-bold tracking-tight">
              {score.percent}%
            </span>
            <span className="text-sm text-muted-foreground">
              {score.correct} of {score.total} correct
            </span>
          </div>
          {caption && (
            <div className="mt-1 text-xs text-muted-foreground">{caption}</div>
          )}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>

      <div>
        <div
          className="flex h-2 w-full gap-x-0.5 overflow-hidden rounded-full"
          aria-hidden
        >
          {parts.map((grade) => (
            <div
              key={grade}
              className={GRADES[grade].bar}
              style={{ flexGrow: score[grade] }}
            />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {parts.map((grade) => (
            <span
              key={grade}
              className={cn("font-medium", GRADES[grade].text)}
            >
              {score[grade]} {GRADES[grade].label.toLowerCase()}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
