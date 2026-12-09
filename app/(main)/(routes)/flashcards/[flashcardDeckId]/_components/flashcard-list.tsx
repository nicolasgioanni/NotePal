import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { FlashcardDeck } from "@/models/types";
import { cn } from "@/lib/utils";
import { EditFlashcardButton } from "./edit-flashcard-button";

interface FlashcardDeckListProps {
  initialData: FlashcardDeck;
  /** When false the backs are blurred, so the list doesn't spoil a session. */
  showAnswers: boolean;
}

export const FlashcardList = ({
  initialData,
  showAnswers,
}: FlashcardDeckListProps) => {
  if (!initialData.id) return <FlashcardList.Skeleton />;

  const { flashcards, id } = initialData;

  return (
    <div className="flex flex-col divide-y overflow-hidden rounded-lg border">
      {flashcards.map((flashcard) => (
        <div
          key={flashcard.id}
          className="group flex px-4 py-3 transition-colors hover:bg-sidebar"
        >
          <div className="flex w-full">
            <h3 className="w-1/2 text-wrap text-sm font-medium">
              {flashcard.front}
            </h3>
            <Separator
              orientation="vertical"
              className="mx-4"
            />
            <p
              aria-hidden={!showAnswers}
              className={cn(
                "content w-1/2 text-sm text-muted-foreground transition-[filter] duration-200 motion-reduce:transition-none",
                !showAnswers && "select-none blur-[5px]"
              )}
            >
              {flashcard.back}
            </p>
            <div className="-my-1 ml-1 flex items-start gap-x-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100">
              <EditFlashcardButton
                deckId={id}
                flashcard={flashcard}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

FlashcardList.Skeleton = function FlashcardListSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-y-2">
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
};
