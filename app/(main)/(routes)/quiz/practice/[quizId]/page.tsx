"use client";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useQuizById } from "@/hooks/use-live-data";
import { Body } from "./_components/body";

export default function QuizPracticePage() {
  const params = useParams();
  const quizId = params.quizId as string;
  const { quiz, isLoading, error } = useQuizById(quizId);

  if (isLoading) {
    return (
      <div className="h-2/3 flex justify-center items-center min-h-96">
        <Loader2 className="h-6 w-6 shrink-0 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // The quiz layout handles a missing or deleted quiz.
  if (!quiz || error) return null;

  return (
    <Body
      quizId={quizId}
      title={quiz.title}
    />
  );
}
