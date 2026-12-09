"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, RotateCcw } from "lucide-react";
import { AnswerFeedback } from "@/app/(main)/(routes)/quiz/_components/answer-feedback";
import { OptionList } from "@/app/(main)/(routes)/quiz/_components/option-list";
import { QuestionReview } from "@/app/(main)/(routes)/quiz/_components/question-review";
import { QuestionTypeBadge } from "@/app/(main)/(routes)/quiz/_components/question-type-badge";
import { ScoreSummary } from "@/app/(main)/(routes)/quiz/_components/score-summary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  gradeAnswer,
  hasOptions,
  isAnswered,
  LIMITS,
  questionType,
  scoreOf,
  toUserAnswer,
  type QuizResponse,
} from "@/lib/quiz";
import { AnswerGrade, Question, UserAnswer } from "@/models/types";

interface QuizViewProps {
  questions: Question[];
}

const HINTS = {
  multiple_choice: "Choose one answer.",
  true_false: "Is this statement true or false?",
  multiple_select: "Select all that apply.",
  fill_blank: "Type the word or phrase that fills the blank.",
  short_answer:
    "Answer in a sentence or two, then compare it with the model answer.",
};

/**
 * A published quiz: one question at a time, graded in the browser, then the
 * score and a review of every answer. Short answers are graded by the
 * visitor against the model answer. Nothing is saved or sent anywhere.
 */
export function QuizView({ questions }: QuizViewProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<UserAnswer[]>([]);
  const [response, setResponse] = useState<QuizResponse>({});
  // A short answer was checked: the visitor grades it themselves.
  const [selfGrading, setSelfGrading] = useState(false);
  const [finished, setFinished] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  const question = questions[index];
  const saved = answers.find((answer) => answer.questionId === question?.id);
  const isLast = index === questions.length - 1;

  const check = () => {
    if (!question || saved || selfGrading || !isAnswered(question, response)) {
      return;
    }
    const graded = gradeAnswer(question, response);
    if (graded) setAnswers([...answers, graded]);
    else setSelfGrading(true);
  };

  const gradeMyself = (grade: AnswerGrade) => {
    if (!question) return;
    setAnswers([...answers, toUserAnswer(question, response, grade)]);
    setSelfGrading(false);
  };

  const next = () => {
    if (!saved) return;
    setResponse({});
    if (isLast) setFinished(true);
    else setIndex(index + 1);
  };

  const restart = () => {
    setIndex(0);
    setAnswers([]);
    setResponse({});
    setSelfGrading(false);
    setFinished(false);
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

  // Enter checks the answer and then moves on. Re-attached every render so
  // it always sees the current question.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (finished || event.key !== "Enter" || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target !== document.body && !container.current?.contains(target)) {
        return;
      }
      if (event.shiftKey && target.tagName === "TEXTAREA") return;
      // Enter on a button or link activates it, except on an option, where
      // it checks the answer (Space picks options).
      const control = target.closest("button, a") as HTMLElement | null;
      if (control && !("quizOption" in control.dataset)) return;
      event.preventDefault();
      if (saved) next();
      else check();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!question) {
    return (
      <p className="text-muted-foreground">This quiz has no questions yet.</p>
    );
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-y-6">
        <ScoreSummary
          score={scoreOf({ questions, userAnswers: answers })}
          caption="Your answers aren't saved."
        >
          <Button
            variant="outline"
            onClick={restart}
            className="gap-x-2"
          >
            <RotateCcw className="h-4 w-4" />
            Take it again
          </Button>
        </ScoreSummary>
        <div className="flex flex-col gap-y-3">
          {questions.map((item, position) => (
            <QuestionReview
              key={item.id}
              question={item}
              answer={answers.find((answer) => answer.questionId === item.id)}
              number={position + 1}
            />
          ))}
        </div>
      </div>
    );
  }

  const type = questionType(question);
  const total = questions.length;
  // A checked question shows the saved answer, not the draft.
  const shown: QuizResponse = saved
    ? { answer: saved.answer, answers: saved.answers }
    : response;
  const locked = !!saved || selfGrading;

  return (
    <div
      ref={container}
      className="flex flex-col"
    >
      <div
        role="progressbar"
        aria-label="Quiz progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answers.length}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${(answers.length / total) * 100}%` }}
        />
      </div>

      <div
        key={question.id}
        className="mt-8 flex flex-col gap-y-6"
      >
        <div className="flex flex-col gap-y-3">
          <div className="flex items-center gap-x-2 text-sm text-muted-foreground">
            <span>
              Question {index + 1} of {total}
            </span>
            <QuestionTypeBadge type={type} />
          </div>
          <h2 className="whitespace-pre-wrap text-xl font-semibold leading-snug sm:text-2xl">
            {question.question}
          </h2>
          <p className="text-sm text-muted-foreground">{HINTS[type]}</p>
        </div>

        {hasOptions(type) && (
          <OptionList
            question={question}
            picked={shown.answers ?? (shown.answer ? [shown.answer] : [])}
            revealed={!!saved}
            onPick={pick}
          />
        )}

        {type === "fill_blank" && (
          <Input
            // Not on the first question: the page shouldn't open with the
            // keyboard up on a phone.
            autoFocus={index > 0}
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
            autoFocus={index > 0}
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
          />
        )}

        {selfGrading && !saved && (
          <div
            role="status"
            className="flex flex-col gap-y-3 rounded-lg border p-4 text-sm"
          >
            <p className="font-medium">
              Compare your answer with the model answer and grade it yourself.
            </p>
            <div>
              <div className="section-label">Model answer</div>
              <p className="mt-0.5 whitespace-pre-wrap">{question.answer}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => gradeMyself("correct")}
              >
                I got it right
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => gradeMyself("incorrect")}
              >
                I missed it
              </Button>
            </div>
          </div>
        )}

        {(!selfGrading || saved) && (
          <div className="flex justify-end">
            <Button
              className="min-w-[104px]"
              disabled={!saved && !isAnswered(question, response)}
              onClick={saved ? next : check}
            >
              {!saved ? "Check" : isLast ? "Finish" : "Next"}
              {saved && <ChevronRight className="ml-1 h-4 w-4" />}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
