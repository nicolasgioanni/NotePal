"use client";

import { useParams } from "next/navigation";
import { useQuizById } from "@/hooks/use-live-data";
import { ItemGate } from "@/components/item-gate";

/** A quiz's overview, practice and results pages all need the quiz to exist. */
const QuizGate = ({
  quizId,
  children,
}: {
  quizId: string;
  children: React.ReactNode;
}) => {
  const { quiz, isLoading } = useQuizById(quizId);

  return (
    <ItemGate
      id={quizId}
      found={!!quiz}
      isLoading={isLoading}
    >
      {children}
    </ItemGate>
  );
};

const QuizLayout = ({ children }: { children: React.ReactNode }) => {
  // Not set on /quiz/create.
  const quizId = useParams().quizId as string | undefined;

  return (
    <main className="h-full overflow-y-auto">
      {quizId ? <QuizGate quizId={quizId}>{children}</QuizGate> : children}
    </main>
  );
};

export default QuizLayout;
