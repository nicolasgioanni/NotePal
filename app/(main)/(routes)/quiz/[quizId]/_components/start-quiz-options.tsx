"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play, RotateCcw, Shuffle, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startPracticeQuiz } from "@/db/firebase/practice-quiz";
import useLocalStorage from "@/hooks/use-local-storage";
import { usePracticeQuizById } from "@/hooks/use-live-data";
import {
  DEFAULT_PRACTICE_SETTINGS,
  hasOptions,
  missedQuestionIds,
  optionsFor,
  questionType,
} from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { PracticeQuizResult, Quiz } from "@/models/types";
import { QuestionTypeBadge } from "../../_components/question-type-badge";
import {
  handOffSession,
} from "../../_components/quiz-session";

interface StartQuizOptionsProps {
  initialData: Quiz;
  /** The latest attempt, for "missed only". */
  lastResult?: PracticeQuizResult;
}

/** An option for the next quiz: a quiet toggle that turns blue when on. */
const Option = ({
  icon: Icon,
  label,
  title,
  pressed,
  onChange,
}: {
  icon: typeof Shuffle;
  label: string;
  title?: string;
  pressed: boolean;
  onChange: (pressed: boolean) => void;
}) => (
  <button
    type="button"
    title={title}
    aria-pressed={pressed}
    onClick={() => onChange(!pressed)}
    className={cn(
      "flex h-7 items-center gap-x-1.5 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transition-none",
      pressed &&
        "bg-brand/10 font-medium text-brand hover:bg-brand/15 hover:text-brand",
    )}
  >
    <Icon className="h-3.5 w-3.5" />
    {label}
  </button>
);

/**
 * Top of the quiz overview: a miniature of the next question (never its
 * answers) next to the button that starts or resumes a practice session, and
 * the options for a new one.
 */
export const StartQuizOptions = ({
  initialData,
  lastResult,
}: StartQuizOptionsProps) => {
  const id = initialData.id!;
  const router = useRouter();
  const { practiceQuiz } = usePracticeQuizById(id);
  const [starting, setStarting] = useState(false);
  // How the user likes to practise is remembered across quizzes.
  const [saved, setSaved] = useLocalStorage("notepal:practice-settings", {
    shuffleQuestions: DEFAULT_PRACTICE_SETTINGS.shuffleQuestions,
    shuffleAnswers: DEFAULT_PRACTICE_SETTINGS.shuffleAnswers,
  });
  const [onlyMissed, setOnlyMissed] = useState(false);

  // Missed last time and still in the quiz.
  const missedIds = new Set(lastResult ? missedQuestionIds(lastResult) : []);
  const missed = initialData.questions.filter((question) =>
    missedIds.has(question.id),
  ).length;

  const count = initialData.questions.length;
  const answered = practiceQuiz?.userAnswers.length ?? 0;
  // The question practice opens on: the current one of the session in
  // progress, otherwise the quiz's first.
  const previewTotal = practiceQuiz?.questions.length ?? count;
  const previewIndex = practiceQuiz
    ? Math.min(practiceQuiz.currentQuestionIndex, previewTotal - 1)
    : 0;
  const preview = (practiceQuiz ?? initialData).questions[previewIndex];

  const open = () => router.push(`/quiz/practice/${id}`);

  const start = async () => {
    setStarting(true);
    try {
      const session = await startPracticeQuiz(id, {
        ...saved,
        onlyMissed: onlyMissed && missed > 0,
      });
      handOffSession(id, session);
      open();
    } catch (error) {
      console.error("Failed to start quiz", error);
      toast.error("Couldn't start the quiz.");
      setStarting(false);
    }
  };

  const primary = practiceQuiz ? open : start;

  return (
    <section className="overflow-hidden rounded-xl border bg-sidebar">
      <div className="flex flex-col items-center gap-x-8 gap-y-6 p-6 sm:flex-row sm:p-7">
        <button
          type="button"
          onClick={primary}
          disabled={starting}
          aria-label={practiceQuiz ? "Resume quiz" : "Start quiz"}
          className="group w-full max-w-[280px] shrink-0 rounded-xl outline-none"
        >
          {/* A miniature of the next question: its text and empty answer
            slots, never the options themselves. */}
          <span
            className="flex flex-col gap-y-2.5 rounded-xl border bg-card p-4 text-left shadow-card transition-colors group-hover:border-foreground/15 group-focus-visible:ring-2 group-focus-visible:ring-ring/60"
          >
            <span className="flex items-center gap-x-2 text-xs text-muted-foreground">
              Question {previewIndex + 1} of {previewTotal}
              {preview && (
                <QuestionTypeBadge
                  type={questionType(preview)}
                  className="h-5 px-1.5 text-[11px]"
                />
              )}
            </span>
            <span className="line-clamp-3 min-h-10 text-sm font-semibold leading-snug">
              {preview?.question}
            </span>
            <span aria-hidden className="flex flex-col gap-y-1.5">
              {preview && hasOptions(questionType(preview)) ? (
                Array.from(
                  { length: Math.min(optionsFor(preview).length, 3) },
                  (_, row) => (
                    <span
                      key={row}
                      className="flex h-7 items-center gap-x-2 rounded-md border px-2.5"
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-input" />
                      <span
                        className="h-1.5 rounded-full bg-muted"
                        style={{ width: `${[55, 70, 40][row]}%` }}
                      />
                    </span>
                  ),
                )
              ) : (
                <span className="flex h-12 rounded-md border px-2.5 pt-2.5">
                  <span className="h-1.5 w-1/3 rounded-full bg-muted" />
                </span>
              )}
            </span>
          </span>
        </button>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-y-5 sm:items-start">
          <div className="text-center sm:text-left">
            <h2 className="text-lg font-semibold leading-tight">
              {practiceQuiz
                ? "Quiz in progress"
                : `${count} ${count === 1 ? "question" : "questions"}`}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {practiceQuiz
                ? `${answered} of ${practiceQuiz.questions.length} answered. Pick up where you left off.`
                : "One question at a time. Check each answer, then review how you did."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Button
              data-gs="quiz-start"
              className="min-w-[132px] gap-x-2"
              disabled={starting}
              onClick={primary}
            >
              {starting && !practiceQuiz ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              {practiceQuiz ? "Resume quiz" : "Start quiz"}
            </Button>
            {practiceQuiz && (
              <Button
                variant="ghost"
                className="gap-x-2 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
                disabled={starting}
                onClick={start}
              >
                {starting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Start over
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* How the next quiz is put together. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t px-6 py-3 sm:px-7">
        <span className="section-label">
          {practiceQuiz ? "When you start over" : "Options"}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {count > 1 && (
            <Option
              icon={Shuffle}
              label="Shuffle questions"
              pressed={saved.shuffleQuestions}
              onChange={(shuffleQuestions) =>
                setSaved({ ...saved, shuffleQuestions })
              }
            />
          )}
          <Option
            icon={Shuffle}
            label="Shuffle answers"
            pressed={saved.shuffleAnswers}
            onChange={(shuffleAnswers) =>
              setSaved({ ...saved, shuffleAnswers })
            }
          />
          {missed > 0 && (
            <Option
              icon={Target}
              label={`Missed only (${missed})`}
              title="Only the questions I missed last time"
              pressed={onlyMissed}
              onChange={setOnlyMissed}
            />
          )}
        </div>
      </div>
    </section>
  );
};
