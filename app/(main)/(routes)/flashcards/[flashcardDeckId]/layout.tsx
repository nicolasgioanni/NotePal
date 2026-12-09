"use client";

import { useParams } from "next/navigation";
import { useFlashcardDeckById } from "@/hooks/use-live-data";
import { ItemGate } from "@/components/item-gate";

const FlashcardDeckLayout = ({ children }: { children: React.ReactNode }) => {
  const deckId = useParams().flashcardDeckId as string;
  const { flashcardDeck, isLoading } = useFlashcardDeckById(deckId);

  return (
    <ItemGate
      id={deckId}
      found={!!flashcardDeck}
      isLoading={isLoading}
    >
      <main className="min-h-full flex justify-center">{children}</main>
    </ItemGate>
  );
};

export default FlashcardDeckLayout;
