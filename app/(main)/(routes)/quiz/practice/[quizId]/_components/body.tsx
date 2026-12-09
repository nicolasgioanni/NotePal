"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  ChevronRight,
  Loader2,
  RotateCcw,
  WandSparkles,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  getOrCreatePracticeQuiz,
  resetPracticeQuiz,
  submitPracticeAnswer,
  updatePracticeQuiz,
} from "@/db/firebase/practice-quiz";
import { createQuizResult } from "@/db/firebase/quiz-result";
import { reportGettingStarted } from "@/hooks/use-getting-started";
import {
  gradeAnswer,
  hasOptions,
  isAnswered,
  LIMITS,
  optionsFor,
  questionType,
  scoreOf,
  type QuizResponse,
} from "@/lib/quiz";
import { AnswerGrade, PracticeQuiz, UserAnswer } from "@/models/types";
import { PageTopbar } from "../../../../_components/page-topbar";
import { AnswerFeedback } from "../../../_components/answer-feedback";
import { ExplainChat } from "../../../_components/explain-chat";
import { OptionList } from "../../../_components/option-list";
import { QuestionTypeBadge } from "../../../_components/question-type-badge";
import {
  clearSession,
  peekSession,
} from "../../../_components/quiz-session";

interface BodyProps {
  quizId: string;
  title: string;
}

const HINTS = {
  multiple_choice: "Choose one answer.",
  true_false: "Is this statement true or false?",
  multiple_select: "Select all that apply.",
  fill_blank: "Type the word or phrase that fills the blank.",
  short_answer: "Answer in a sentence or two. AI grades your answer.",
};

/**
 * A practice session: one question at a time. "Check" grades the answer and
 * shows feedback, "Next" moves on. Every answer is saved as it is checked, so
 * leaving and coming back resumes where the user left off.
 */
export const Body = ({ quizId, title }: BodyProps) => {
  const router = useRouter();
  // A session started a moment ago on the overview arrives with the
  // navigation; otherwise it is loaded (or created) here.
  const [handedOff] = useState(() => peekSession(quizId));
  const [session, setSession] = useState<PracticeQuiz | null>(() =>
    handedOff ? (JSON.parse(handedOff) as PracticeQuiz) : null
  );
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState<QuizResponse>({});
  const [grading, setGrading] = useState(false);
  // AI grading failed: the user grades their short answer themselves.
  const [selfGrading, setSelfGrading] = useState(false);
  const [busy, setBusy] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  // Saves run one after another, and finishing waits for the last one.
  const saves = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (handedOff) {
      clearSession(quizId);
      return;
    }
    let cancelled = false;
    getOrCreatePracticeQuiz(quizId)
      .then((json) => {
        if (cancelled) return;
        const loaded = JSON.parse(json) as PracticeQuiz;
        setSession(loaded);
        setIndex(
          Math.min(loaded.currentQuestionIndex, loaded.questions.length - 1)
        );
      })
      .catch((error) => {
        console.error("Failed to load the practice quiz", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [quizId, handedOff]);

  const exit = () => router.push(`/quiz/${quizId}`);

  const question = session?.questions[index];
  const saved = session?.userAnswers.find(
    (answer) => answer.questionId === question?.id
  );
  const isLast = !!session && index === session.questions.length - 1;

  const queue = (write: () => Promise<unknown>) => {
    saves.current = saves.current.then(write).catch((error) => {
      console.error("Failed to save practice progress", error);
      toast.error("Couldn't save your progress.");
    });
  };

  const record = (answer: UserAnswer) =>
    setSession(
      (current) =>
        current && { ...current, userAnswers: [...current.userAnswers, answer] }
    );

  const check = async () => {
    if (!question || saved || grading || !isAnswered(question, response)) return;

    const graded = gradeAnswer(question, response);
    if (graded) {
      // The server grades it again when saving; this is just instant feedback.
      record(graded);
      queue(() => submitPracticeAnswer(quizId, question.id, response));
      return;
    }

    setGrading(true);
    try {
      const result = await fetch("/api/grade-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId,
          questionId: question.id,
          answer: response.answer,
        }),
      });
      if (!result.ok) {
        const body = await result.json().catch(() => ({}));
        // The usage limit was reached: say so, then let them grade the answer themselves.
        if (result.status === 402 && body.error) toast.message(body.error);
        throw new Error(body.error ?? "Failed to grade answer");
      }
      record((await result.json()) as UserAnswer);
    } catch (error) {
      console.error("AI grading failed", error);
      setSelfGrading(true);
    } finally {
      setGrading(false);
    }
  };

  const gradeMyself = async (grade: AnswerGrade) => {
    if (!question) return;
    setGrading(true);
    try {
      record(await submitPracticeAnswer(quizId, question.id, response, grade));
      setSelfGrading(false);
    } catch (error) {
      console.error("Failed to save the answer", error);
      toast.error("Couldn't save your answer.");
    } finally {
      setGrading(false);
    }
  };

  const next = async () => {
    if (!session || !saved || busy) return;

    if (!isLast) {
      setIndex(index + 1);
      setResponse({});
      queue(() =>
        updatePracticeQuiz(quizId, { currentQuestionIndex: index + 1 })
      );
      return;
    }

    setBusy(true);
    try {
      await saves.current;
      await createQuizResult(quizId);
      reportGettingStarted("take-quiz");
      router.push(`/quiz/results/${quizId}`);
    } catch (error) {
      console.error("Failed to finish the quiz", error);
      toast.error("Couldn't save your result.");
      setBusy(false);
    }
  };

  const restart = async () => {
    setBusy(true);
    try {
      await saves.current;
      await resetPracticeQuiz(quizId);
      setSession(
        (current) => current && { ...current, userAnswers: [] }
      );
      setIndex(0);
      setResponse({});
      setSelfGrading(false);
    } catch (error) {
      console.error("Failed to restart the quiz", error);
      toast.error("Failed to restart quiz");
    } finally {
      setBusy(false);
    }
  };

  const pick = (option: string) => {
    if (!question || saved) return;
    if (questionType(question) !== "multiple_select") {
      setResponse({ answer: option });
      return;
    }
    const picked = response.answers ?? [];
    setResponse({
      answers: picked.includes(option)
        ? picked.filter((value) => value !== option)
        : [...picked, option],
    });
  };

  // Keyboard: 1-9 pick an option, Enter checks the answer and then moves on.
  // Re-attached every render so it always sees the current question.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!question || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.defaultPrevented || event.repeat) return;
      // A dialog or menu (search, sidebar menus) has the keyboard.
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;

      const target = event.target as HTMLElement;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;
      const inQuiz = !!container.current?.contains(target);
      if (typing && !inQuiz) return;

      if (event.key === "Enter") {
        if (event.shiftKey && target.tagName === "TEXTAREA") return;
        // Enter on a button or link activates it, except on an option, where
        // it checks the answer (Space picks options).
        const control = target.closest("button, a") as HTMLElement | null;
        if (control && !("quizOption" in control.dataset)) return;
        event.preventDefault();
        if (saved) next();
        else if (!selfGrading) check();
        return;
      }

      const option = optionsFor(question)[Number(event.key) - 1];
      if (!typing && !saved && option && /^[1-9]$/.test(event.key)) {
        event.preventDefault();
        pick(option);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const topbar = (
    <PageTopbar
      icon={<WandSparkles />}
      title="Practice"
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Restart"
            className="h-7 w-7 text-muted-foreground"
            onClick={restart}
            disabled={busy || !session || session.userAnswers.length === 0}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Restart</p>
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Exit"
            className="h-7 w-7 text-muted-foreground"
            onClick={exit}
          >
            <X className="h-[18px] w-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Exit</p>
        </TooltipContent>
      </Tooltip>
    </PageTopbar>
  );

  if (failed || !session || !question) {
    return (
      <div className="flex min-h-full w-full flex-col">
        {topbar}
        <div className="flex min-h-96 flex-1 flex-col items-center justify-center gap-y-3">
          {failed ? (
            <>
              <p className="text-sm text-muted-foreground">
                This quiz couldn&apos;t be started. It may have no questions.
              </p>
              <Button
                variant="outline"
                onClick={() => router.push(`/quiz/${quizId}`)}
              >
                Back to quiz
              </Button>
            </>
          ) : (
            <Loader2 className="h-6 w-6 shrink-0 animate-spin text-muted-foreground" />
          )}
        </div>
      </div>
    );
  }

  const type = questionType(question);
  const total = session.questions.length;
  const score = scoreOf(session);
  const answered = session.userAnswers.length;
  // A checked question shows the saved answer, not the draft.
  const shown: QuizResponse = saved
    ? { answer: saved.answer, answers: saved.answers }
    : response;
  const locked = !!saved || grading || selfGrading;

  return (
    <div className="flex min-h-full w-full flex-col">
      {topbar}
      <div
        ref={container}
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 pb-20 pt-6 md:pt-10"
      >
        <div className="flex flex-col gap-y-3">
          <div className="flex items-center justify-between gap-x-3">
            <p className="truncate text-sm text-muted-foreground">{title}</p>
            <div className="flex h-7 shrink-0 items-center gap-x-2.5 rounded-md border px-2 text-sm font-medium">
              <div className="flex items-center gap-x-1.5 text-emerald-600 dark:text-emerald-500">
                <CheckCircle className="h-4 w-4" />
                <span className="sr-only">Correct: </span>
                {score.correct}
              </div>
              <Separator orientation="vertical" />
              <div className="flex items-center gap-x-1.5 text-destructive">
                <span className="sr-only">Not correct: </span>
                {answered - score.correct}
                <XCircle className="h-4 w-4" />
              </div>
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={answered}
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${(answered / total) * 100}%` }}
            />
          </div>
        </div>

        <div
          key={question.id}
          className="mt-8 flex flex-col gap-y-6 md:mt-10"
        >
          <div className="flex flex-col gap-y-3">
            <div className="flex items-center gap-x-2 text-sm text-muted-foreground">
              <span>
                Question {index + 1} of {total}
              </span>
              <QuestionTypeBadge type={type} />
            </div>
            <h1 className="whitespace-pre-wrap text-xl font-semibold leading-snug sm:text-2xl">
              {question.question}
            </h1>
            <p className="text-sm text-muted-foreground">{HINTS[type]}</p>
          </div>

          {hasOptions(type) && (
            <OptionList
              question={question}
              picked={shown.answers ?? (shown.answer ? [shown.answer] : [])}
              revealed={!!saved}
              onPick={pick}
              showKeys
            />
          )}

          {type === "fill_blank" && (
            <Input
              autoFocus
              aria-label="Your answer"
              placeholder="Your answer"
              className="h-11 rounded-lg px-4 text-base"
              autoComplete="off"
              spellCheck={false}
              maxLength={LIMITS.blankAnswer}
              readOnly={locked}
              value={shown.answer ?? ""}
              onChange={(event) => setResponse({ answer: event.target.value })}
            />
          )}

          {type === "short_answer" && (
            <Textarea
              autoFocus
              aria-label="Your answer"
              placeholder="Write your answer…"
              className="min-h-[120px] resize-none rounded-lg px-4 py-3 text-base"
              maxLength={LIMITS.response}
              readOnly={locked}
              value={shown.answer ?? ""}
              onChange={(event) => setResponse({ answer: event.target.value })}
            />
          )}

          {saved && (
            <AnswerFeedback
              question={question}
              answer={saved}
            >
              <ExplainChat
                quizId={quizId}
                question={question}
                answer={saved}
              />
            </AnswerFeedback>
          )}

          {selfGrading && !saved && (
            <div
              role="status"
              className="flex flex-col gap-y-3 rounded-lg border p-4 text-sm"
            >
              <p className="font-medium">
                AI grading isn&apos;t available right now. Compare your answer
                with the model answer and grade it yourself.
              </p>
              <div>
                <div className="section-label">Model answer</div>
                <p className="mt-0.5 whitespace-pre-wrap">{question.answer}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={grading}
                  onClick={() => gradeMyself("correct")}
                >
                  I got it right
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={grading}
                  onClick={() => gradeMyself("incorrect")}
                >
                  I missed it
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={grading}
                  onClick={() => {
                    setSelfGrading(false);
                    check();
                  }}
                >
                  Try AI again
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-x-3">
            <p className="hidden text-xs text-muted-foreground sm:block">
              {saved ? (
                <>
                  Press <kbd className="font-sans font-medium">Enter</kbd> to
                  continue
                </>
              ) : (
                <>
                  {hasOptions(type) && (
                    <>
                      <kbd className="font-sans font-medium">
                        1–{optionsFor(question).length}
                      </kbd>{" "}
                      to choose ·{" "}
                    </>
                  )}
                  <kbd className="font-sans font-medium">Enter</kbd> to check
                </>
              )}
            </p>
            {!selfGrading || saved ? (
              <Button
                className="ml-auto min-w-[104px]"
                disabled={
                  busy || grading || (!saved && !isAnswered(question, response))
                }
                onClick={saved ? next : check}
              >
                {(grading || (busy && isLast)) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {grading
                  ? "Grading…"
                  : !saved
                    ? "Check"
                    : isLast
                      ? "Finish"
                      : "Next"}
                {saved && !busy && <ChevronRight className="ml-1 h-4 w-4" />}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
