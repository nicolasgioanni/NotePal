import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { questionType, QUESTION_TYPES, scoreOf } from "@/lib/quiz";
import { PracticeQuizResult, Quiz } from "@/models/types";
import { QuestionTypeBadge } from "../../_components/question-type-badge";
import { bestAttempt } from "../../_components/attempts";
import { timeAgo } from "../../_components/time-ago";

interface QuizStatsProps {
  quiz: Quiz;
  /** Finished attempts, newest first. */
  results: PracticeQuizResult[];
}

const Stat = ({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) => (
  <div className="flex flex-col gap-y-0.5 px-4 py-3">
    <span className="section-label">{label}</span>
    <span className="text-2xl font-semibold tracking-tight">{value}</span>
    <span className="min-h-4 text-xs text-muted-foreground">{detail}</span>
  </div>
);

/** What's in the quiz (how many questions of which types) and how the user
 *  has done on it so far. */
export const QuizStats = ({ quiz, results }: QuizStatsProps) => {
  const counts = new Map<string, number>();
  quiz.questions.forEach((question) => {
    const type = questionType(question);
    counts.set(type, (counts.get(type) ?? 0) + 1);
  });

  const last = results[0] && scoreOf(results[0]);
  const bestResult = bestAttempt(results);
  const best = bestResult && scoreOf(bestResult);

  return (
    <div className="flex flex-col gap-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-sm text-muted-foreground">
          {quiz.questions.length}{" "}
          {quiz.questions.length === 1 ? "question" : "questions"}
        </span>
        {QUESTION_TYPES.filter(({ type }) => counts.has(type)).map(({ type }) => (
          <QuestionTypeBadge
            key={type}
            type={type}
            count={counts.get(type)}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 divide-x overflow-hidden rounded-lg border">
        <Stat
          label="Best score"
          value={best ? `${best.percent}%` : "–"}
          detail={best ? `${best.correct} of ${best.total} correct` : "No attempts yet"}
        />
        <Stat
          label="Last score"
          value={last ? `${last.percent}%` : "–"}
          detail={last ? timeAgo(results[0].dateCreated) : undefined}
        />
        <Link
          href={`/quiz/${quiz.id}?tab=attempts`}
          scroll={false}
          className="group relative outline-none transition-colors hover:bg-sidebar focus-visible:bg-sidebar"
        >
          <Stat
            label="Attempts"
            value={String(results.length)}
            detail={results.length ? "View history" : undefined}
          />
          <ChevronRight className="absolute right-3 top-3 h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
        </Link>
      </div>
    </div>
  );
};
