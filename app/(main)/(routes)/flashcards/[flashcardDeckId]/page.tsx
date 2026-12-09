"use client";
import { useParams } from "next/navigation";
import { useFlashcardDeckById } from "@/hooks/use-live-data";
import { FlashcardDeckTitle } from "./_components/flashcard-deck-title";
import { FlashcardDeckBody } from "./_components/flashcard-deck-body";
import { PageTopbar } from "../../_components/page-topbar";
import { FavoriteButton } from "../../_components/favorite-button";
import { Share } from "../../_components/share";
import { useTrackOpened } from "@/hooks/use-item-state";
import { TrashBanner } from "../../_components/trash-banner";
import { Zap } from "lucide-react";
import { ItemIcon } from "@/components/item-icon";
import "./study.css";

export default function FlashcardDeckPage() {
  const params = useParams();
  const { flashcardDeck, isLoading, error } = useFlashcardDeckById(
    params.flashcardDeckId as string
  );
  useTrackOpened("flashcardDecks", params.flashcardDeckId as string, !!flashcardDeck && !flashcardDeck.deletedAt);

  if (error) return <div>Something went wrong</div>;

  return (
    <div className="flex min-h-full w-full flex-col">
      <PageTopbar
        icon={
          <ItemIcon
            icon={flashcardDeck?.icon}
            fallback={Zap}
            size={16}
          />
        }
        title={flashcardDeck?.title}
      >
        {/* An item in the trash can't be a favorite or be shared. */}
        {!flashcardDeck?.deletedAt && (
          <FavoriteButton
            entity="flashcardDecks"
            id={flashcardDeck?.id}
          />
        )}
        {flashcardDeck && !flashcardDeck.deletedAt && (
          <Share
            type="deck"
            item={flashcardDeck}
          />
        )}
      </PageTopbar>
      {flashcardDeck?.deletedAt && (
        <TrashBanner
          entity="flashcardDecks"
          item={flashcardDeck}
        />
      )}
      <div className="page-container">
        <FlashcardDeckTitle initialData={flashcardDeck} />
        <FlashcardDeckBody initialData={flashcardDeck} />
      </div>
    </div>
  );
}
