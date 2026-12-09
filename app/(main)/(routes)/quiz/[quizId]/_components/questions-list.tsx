import { Skeleton } from "@/components/ui/skeleton";
import { correctAnswers, questionType } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { Quiz } from "@/models/types";
import { QuestionTypeBadge } from "../../_components/question-type-badge";
import { EditQuestionButton } from "./edit-question-button";

interface QuestionListProps {
  initialData: Quiz;
  /** When false the answers are blurred, so the list doesn't spoil the quiz. */
  showAnswers: boolean;
}

export const QuestionList = ({
  initialData,
  showAnswers,
}: QuestionListProps) => {
  if (!initialData.id) return <QuestionList.Skeleton />;

  const { questions, id } = initialData;

  return (
    <div className="flex flex-col divide-y overflow-hidden rounded-lg border">
      {questions.map((question, index) => (
        <div
          key={question.id}
          className="group flex gap-x-3 px-4 py-3 transition-colors hover:bg-sidebar"
        >
          <span className="w-5 shrink-0 pt-0.5 text-right text-xs tabular-nums text-muted-foreground">
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-y-1">
            <h3 className="whitespace-pre-wrap break-words text-sm font-medium">
              {question.question}
            </h3>
            <p
              aria-hidden={!showAnswers}
              className={cn(
                "break-words text-sm text-muted-foreground transition-[filter] duration-200 motion-reduce:transition-none",
                !showAnswers && "select-none blur-[5px]"
              )}
            >
              {correctAnswers(question).join(", ")}
            </p>
            <QuestionTypeBadge
              type={questionType(question)}
              className="mt-1 self-start"
            />
          </div>
          <div className="-my-1 flex items-start opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100">
            <EditQuestionButton
              quizId={id}
              question={question}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

QuestionList.Skeleton = function QuestionListSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-y-2">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
};
