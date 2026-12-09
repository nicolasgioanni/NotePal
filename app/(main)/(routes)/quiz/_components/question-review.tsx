import { hasOptions, questionType } from "@/lib/quiz";
import { Question, UserAnswer } from "@/models/types";
import { AnswerFeedback } from "./answer-feedback";
import { ExplainChat } from "./explain-chat";
import { OptionList } from "./option-list";
import { QuestionTypeBadge } from "./question-type-badge";

interface QuestionReviewProps {
  /** The question as it was asked (from a result or a session). */
  question: Question;
  /** The user's answer to it, if they gave one. */
  answer?: UserAnswer;
  /** 1-based position in the attempt. */
  number: number;
  /** The quiz and saved attempt this is part of; adds the "Explain" chat. */
  explain?: { quizId: string; resultId: string };
}

/**
 * One answered question in a review: the question, the user's answer next
 * to the correct one, and the feedback. Needs nothing but the data stored
 * with a result, so it can be used wherever an attempt is shown.
 */
export const QuestionReview = ({
  question,
  answer,
  number,
  explain,
}: QuestionReviewProps) => {
  const type = questionType(question);

  return (
    <article className="flex flex-col gap-y-3 rounded-lg border p-4 sm:p-5">
      <div className="flex items-center gap-x-2 text-xs text-muted-foreground">
        <span className="font-medium">Question {number}</span>
        <QuestionTypeBadge type={type} />
      </div>
      <h3 className="whitespace-pre-wrap font-medium leading-snug">
        {question.question}
      </h3>

      {hasOptions(type) ? (
        <OptionList
          question={question}
          picked={answer?.answers ?? (answer ? [answer.answer] : [])}
          revealed
        />
      ) : (
        <div>
          <div className="section-label">Your answer</div>
          <p className="mt-0.5 whitespace-pre-wrap text-sm">
            {answer?.answer || (
              <span className="text-muted-foreground">No answer</span>
            )}
          </p>
        </div>
      )}

      <AnswerFeedback
        question={question}
        answer={answer}
      >
        {explain && (
          <ExplainChat
            {...explain}
            question={question}
            answer={answer}
          />
        )}
      </AnswerFeedback>
    </article>
  );
};
