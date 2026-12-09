"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, History, Loader2, RotateCcw, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { startPracticeQuiz } from "@/db/firebase/practice-quiz";
import { useQuizById, useQuizResults } from "@/hooks/use-live-data";
import { missedQuestionIds } from "@/lib/quiz";
import { AttemptHistory } from "../../../_components/attempt-history";
import { AttemptReview } from "../../../_components/attempt-review";
import { DeleteAttemptDialog } from "../../../_components/delete-attempt-dialog";

interface BodyProps {
  quizId: string;
  /** The attempt to review; the latest one when left out. */
  resultId?: string;
}

/**
 * The review of one attempt at a quiz (the latest, or the one in the URL),
 * with a way to retry what was missed and the history of attempts below.
 */
export const Body = ({ quizId, resultId }: BodyProps) => {
  const router = useRouter();
  const { quiz } = useQuizById(quizId);
  const { results, isLoading } = useQuizResults(quizId);
  const [starting, setStarting] = useState<"missed" | "all">();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const attemptsHref = `/quiz/${quizId}?tab=attempts`;
  const result = resultId
    ? results.find((candidate) => candidate.id === resultId)
    : results[0];
  const number = result ? results.length - results.indexOf(result) : 0;

  const header = (
    <div className="flex flex-col gap-y-1">
      <Link
        href={attemptsHref}
        className="-ml-1 mb-2 inline-flex items-center gap-x-1 self-start rounded px-1 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All attempts
      </Link>
      <h1 className="page-title">
        {result ? `Attempt ${number} of ${results.length}` : "Quiz results"}
      </h1>
      {quiz ? (
        <h2 className="text-muted-foreground">{quiz.title}</h2>
      ) : (
        <Skeleton className="h-5 w-40 rounded" />
      )}
    </div>
  );

  if (isLoading || leaving) {
    return (
      <>
        {header}
        <div className="mt-6 flex flex-col gap-y-3">
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </>
    );
  }

  if (!result && resultId) {
    return (
      <>
        {header}
        <div className="flex h-2/3 min-h-[420px] flex-col items-center justify-center">
          <h1 className="mb-1 text-lg font-semibold">Attempt not found</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            It may have been deleted.
          </p>
          <Button
            asChild
            variant="outline"
          >
            <Link href={attemptsHref}>See all attempts</Link>
          </Button>
        </div>
      </>
    );
  }

  if (!result) {
    return (
      <>
        {header}
        <div className="flex h-2/3 min-h-[420px] flex-col items-center justify-center">
          <h1 className="mb-1 text-lg font-semibold">No results found</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            Start the quiz to see your results
          </p>
          <Button asChild>
            <Link href={`/quiz/practice/${quizId}`}>Start quiz</Link>
          </Button>
        </div>
      </>
    );
  }

  // Missed in this attempt and still part of the quiz.
  const missedIds = new Set(missedQuestionIds(result));
  const missed = (quiz?.questions ?? []).filter((question) =>
    missedIds.has(question.id)
  ).length;

  // The attempt keeps its own copy of the questions, so it still shows what
  // was asked after the quiz is edited. Say so when the two differ.
  const current = new Map(
    (quiz?.questions ?? []).map((question) => [question.id, question])
  );
  const edited =
    !!quiz &&
    result.questions.some((asked) => {
      const now = current.get(asked.id);
      return !now || now.question !== asked.question || now.answer !== asked.answer;
    });

  // Deleting the attempt in the URL leaves nothing to show at that URL.
  // (Without one, the page moves on to the latest attempt that is left.)
  const leaveIfShown = (deleted: { id?: string }) => {
    if (deleted.id !== resultId) return;
    setLeaving(true);
    router.replace(attemptsHref);
  };

  const start = async (mode: "missed" | "all") => {
    setStarting(mode);
    try {
      await startPracticeQuiz(
        quizId,
        mode === "missed" ? { onlyMissed: true, resultId: result.id } : {}
      );
      router.push(`/quiz/practice/${quizId}`);
    } catch (error) {
      console.error("Failed to start quiz", error);
      toast.error("Couldn't start the quiz.");
      setStarting(undefined);
    }
  };

  return (
    <>
      {header}
      <div className="mt-6 flex flex-col gap-y-10">
        <AttemptReview
          key={result.id}
          result={result}
          notice={
            edited && (
              <p className="flex items-start gap-x-2 rounded-lg bg-sidebar px-3 py-2 text-sm text-muted-foreground">
                <History className="mt-0.5 h-4 w-4 shrink-0" />
                This quiz has been edited since this attempt. The questions
                below are shown as they were asked.
              </p>
            )
          }
          missedActions={
            missed > 0 && (
              <Button
                size="sm"
                variant="outline"
                disabled={!!starting}
                onClick={() => start("missed")}
              >
                <Target className="mr-2 h-4 w-4" />
                Retry these questions
              </Button>
            )
          }
          actions={
            <>
              {missed > 0 && (
                <Button
                  disabled={!!starting}
                  onClick={() => start("missed")}
                >
                  {starting === "missed" ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Target className="mr-2 h-4 w-4" />
                  )}
                  Retry missed questions ({missed})
                </Button>
              )}
              <Button
                variant="outline"
                disabled={!!starting}
                onClick={() => start("all")}
              >
                {starting === "all" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="mr-2 h-4 w-4" />
                )}
                Retake quiz
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete attempt"
                title="Delete attempt"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          }
        />

        <AttemptHistory
          quizId={quizId}
          results={results}
          selectedId={result.id}
          onDeleted={leaveIfShown}
        />
        <DeleteAttemptDialog
          result={confirmDelete ? result : undefined}
          onClose={() => setConfirmDelete(false)}
          onDeleted={leaveIfShown}
        />
      </div>
    </>
  );
};
