import { Lightbulb, Sparkles } from "lucide-react";
import { gradeOf, questionType } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { Question, UserAnswer } from "@/models/types";
import { GradeLabel, GRADES } from "./grade";

interface AnswerFeedbackProps {
  question: Question;
  /** Leave out for a question that wasn't answered. */
  answer?: UserAnswer;
  className?: string;
  /** Shown at the end, e.g. the "Explain" button. */
  children?: React.ReactNode;
}

/**
 * What the user sees once a question is answered. For questions with options,
 * the options already show what was right and wrong, so this only adds the
 * explanation. For typed answers it also says whether the answer was right,
 * shows the right answer and the AI's feedback.
 */
export const AnswerFeedback = ({
  question,
  answer,
  className,
  children,
}: AnswerFeedbackProps) => {
  const type = questionType(question);
  const grade = gradeOf(answer) ?? "incorrect";
  const typed = type === "fill_blank" || type === "short_answer";
  const accepted = question.accepted_answers ?? [];

  // Nothing to add under options that already show the result.
  if (!typed && !answer?.feedback && !question.explanation) return null;

  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-y-3 rounded-lg border p-4 text-sm",
        typed ? GRADES[grade].surface : "bg-sidebar",
        className
      )}
    >
      {typed && (
        <GradeLabel
          grade={grade}
          label={answer ? undefined : "Not answered"}
        />
      )}

      {typed && (type === "short_answer" || grade !== "correct") && (
        <div>
          <div className="section-label">
            {type === "short_answer" ? "Model answer" : "Correct answer"}
          </div>
          <p className="mt-0.5 whitespace-pre-wrap">
            {question.answer}
            {accepted.length > 0 && (
              <span className="text-muted-foreground">
                {" "}
                (also accepted: {accepted.join(", ")})
              </span>
            )}
          </p>
        </div>
      )}

      {answer?.feedback && (
        <div className="flex gap-x-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p>
            <span className="sr-only">AI feedback: </span>
            {answer.feedback}
          </p>
        </div>
      )}

      {question.explanation && (
        <div className="flex gap-x-2">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-foreground/90">
            <span className="sr-only">Explanation: </span>
            {question.explanation}
          </p>
        </div>
      )}

      {children}
    </div>
  );
};
