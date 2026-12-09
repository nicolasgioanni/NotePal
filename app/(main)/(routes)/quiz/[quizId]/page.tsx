"use client";
import { useParams } from "next/navigation";

import { QuizTitle } from "./_components/quiz-title";
import { QuizBody } from "./_components/quiz-body";
import { PageTopbar } from "../../_components/page-topbar";
import { FavoriteButton } from "../../_components/favorite-button";
import { Share } from "../../_components/share";
import { useTrackOpened } from "@/hooks/use-item-state";
import { TrashBanner } from "../../_components/trash-banner";
import { WandSparkles } from "lucide-react";
import { ItemIcon } from "@/components/item-icon";
import { useQuizById } from "@/hooks/use-live-data";

export default function QuizPage() {
  const params = useParams();
  const { quiz, isLoading, error } = useQuizById(params.quizId as string);
  useTrackOpened("quizzes", params.quizId as string, !!quiz && !quiz.deletedAt);

  if (error) return <div>Something went wrong</div>;

  return (
    <div className="flex min-h-full w-full flex-col">
      <PageTopbar
        icon={
          <ItemIcon
            icon={quiz?.icon}
            fallback={WandSparkles}
            size={16}
          />
        }
        title={quiz?.title}
      >
        {/* An item in the trash can't be a favorite or be shared. */}
        {!quiz?.deletedAt && (
          <FavoriteButton
            entity="quizzes"
            id={quiz?.id}
          />
        )}
        {quiz && !quiz.deletedAt && (
          <Share
            type="quiz"
            item={quiz}
          />
        )}
      </PageTopbar>
      {quiz?.deletedAt && (
        <TrashBanner
          entity="quizzes"
          item={quiz}
        />
      )}
      <div className="page-container">
        <QuizTitle initialData={quiz} />
        <QuizBody initialData={quiz} />
      </div>
    </div>
  );
}
