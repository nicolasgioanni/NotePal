"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import useLocalStorage from "@/hooks/use-local-storage";
import { useStudyRequests } from "@/hooks/use-study-request";
import { Flashcard, FlashcardDeck } from "@/models/types";
import { AddFlashcardButton } from "./add-flashcard-button";
import { AddFlashcardDialog } from "./add-flashcard-dialog";
import { DeckOverviewHero } from "./deck-overview-hero";
import { FlashcardList } from "./flashcard-list";
import { runDeckTransition } from "./study/deck-transition";
import { StudyMode } from "./study/study-mode";
import { shuffled } from "./study/use-study-session";

interface FlashcardDeckBodyProps {
  initialData?: FlashcardDeck;
}

export const FlashcardDeckBody = ({ initialData }: FlashcardDeckBodyProps) => {
  // The cards of the running study session, in study order; null in the
  // overview. A snapshot, so the session isn't disturbed by live updates.
  const [studyCards, setStudyCards] = useState<Flashcard[] | null>(null);
  const [shuffle, setShuffle] = useLocalStorage("flashcards:shuffle", false);
  const [showAnswers, setShowAnswers] = useLocalStorage(
    "flashcards:show-answers",
    false
  );

  // "Study" in the command menu starts a session on the open deck.
  const studyRequests = useStudyRequests((state) => state.requests);
  const seenRequests = useRef(studyRequests);
  useEffect(() => {
    if (studyRequests === seenRequests.current) return;
    seenRequests.current = studyRequests;
    const cards = initialData?.flashcards ?? [];
    if (cards.length === 0) return;
    runDeckTransition("enter", () =>
      setStudyCards(shuffle ? shuffled(cards) : cards)
    );
  }, [studyRequests, initialData, shuffle]);

  if (!initialData)
    return (
      <div className="h-2/3 flex justify-center items-center min-h-96">
        <Loader2 className="h-6 w-6 shrink-0 animate-spin text-muted-foreground" />
      </div>
    );

  const { flashcards } = initialData;

  if (flashcards.length === 0)
    return (
      <div className="flex h-2/3 min-h-[420px] flex-col items-center justify-center gap-y-8">
        <div className="relative mt-16 aspect-video w-1/3 max-w-[260px]">
          <div className="absolute inset-auto size-full origin-bottom-left -rotate-12 rounded-xl border bg-background shadow-card" />
          <div className="absolute inset-auto size-full origin-bottom-right rotate-12 rounded-xl border bg-background shadow-card" />
          <div className="absolute inset-auto size-full rounded-xl border bg-background shadow-card">
            <div className="size-full p-4 sm:p-5 md:p-6 lg:p-8">
              <div className="flex flex-col size-full gap-y-2 sm:gap-y-3 md:gap-y-4">
                <div className="h-[8%] w-5/6 bg-muted rounded-full" />
                <div className="h-[8%] w-1/2 bg-muted rounded-full" />
                <div className="h-[8%] w-2/3 bg-muted rounded-full" />
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-y-2 text-center">
          <h1 className="text-lg font-semibold">
            Flashcard deck is empty
          </h1>
          <p className="text-sm text-muted-foreground">
            Looks like this deck is empty, <br />
            click on the button to add the first one.
          </p>
          <div className="flex justify-center mt-2">
            <AddFlashcardDialog
              initialData={initialData}
              button={<Button>Add flashcard</Button>}
            />
          </div>
        </div>
      </div>
    );

  const startStudying = () =>
    runDeckTransition("enter", () =>
      setStudyCards(shuffle ? shuffled(flashcards) : flashcards)
    );

  const stopStudying = () =>
    runDeckTransition("exit", () => setStudyCards(null));

  return (
    <div className="mt-6 flex flex-col gap-y-8">
      <DeckOverviewHero
        flashcards={flashcards}
        shuffle={shuffle}
        onShuffleChange={setShuffle}
        onStart={startStudying}
        studying={studyCards !== null}
      />
      <div className="flex flex-col gap-y-3">
        <div className="flex items-center justify-between">
          <h1 className="flex items-baseline gap-x-2 text-sm font-semibold">
            Flashcards in this deck
            <span className="text-xs font-normal text-muted-foreground">
              {flashcards.length}
            </span>
          </h1>
          <div className="flex items-center gap-x-1">
            <Button
              variant="ghost"
              size="hug"
              aria-pressed={showAnswers}
              onClick={() => setShowAnswers(!showAnswers)}
              className="h-6 gap-x-1.5 px-1.5 text-xs text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
            >
              {showAnswers ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {showAnswers ? "Hide answers" : "Show answers"}
            </Button>
            <AddFlashcardButton initialData={initialData} />
          </div>
        </div>
        <FlashcardList
          initialData={initialData}
          showAnswers={showAnswers}
        />
      </div>
      {studyCards && (
        <StudyMode
          title={initialData.title}
          cards={studyCards}
          shuffle={shuffle}
          onExit={stopStudying}
        />
      )}
    </div>
  );
};
