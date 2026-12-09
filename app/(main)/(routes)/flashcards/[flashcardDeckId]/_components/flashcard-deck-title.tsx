"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useRenameItem } from "@/hooks/use-mutations";
import { FlashcardDeck } from "@/models/types";
import { useEffect, useRef, useState } from "react";

interface FlashcardDeckTitleProps {
  initialData?: FlashcardDeck;
}

export const FlashcardDeckTitle = ({
  initialData,
}: FlashcardDeckTitleProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const renameFlashcardDeck = useRenameItem("flashcardDecks");

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
    }
  }, [initialData]);

  const setFlashcardDeckTitle = (title: string) => {
    if (!initialData || !initialData.id) return;
    if (title.trim() === "") title = "Untitled";
    setTitle(title);

    renameFlashcardDeck.mutate({ id: initialData.id, title: title });
  };

  const enableInput = () => {
    if (!initialData) return;
    setIsEditing(true);
    setTimeout(() => {
      setTitle(initialData.title);
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(0, inputRef.current.value.length);
    }, 0);
  };

  const disableInput = () => {
    setFlashcardDeckTitle(title);
    setIsEditing(false);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!initialData) return;

    if (e.key === "Enter") {
      e.preventDefault();
      disableInput();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setTitle(initialData.title == "" ? "Untitled" : initialData.title);
      setIsEditing(false);
    }
  };

  if (!initialData) return <FlashcardDeckTitle.Skeleton />;

  return (
    <div>
      {isEditing ? (
        <Input
          ref={inputRef}
          onClick={enableInput}
          onBlur={disableInput}
          onChange={onChange}
          onKeyDown={onKeyDown}
          value={title}
          className="-ml-1.5 h-12 text-[32px] font-bold leading-tight tracking-[-0.01em] border-transparent px-1.5 py-1 shadow-none focus-visible:border-transparent focus-visible:ring-0"
        />
      ) : (
        <Button
          onClick={enableInput}
          variant="ghost"
          size="hug"
          className="-ml-1.5 h-auto min-h-12 justify-start whitespace-normal text-[32px] font-bold leading-tight tracking-[-0.01em] px-1.5 py-1 hover:bg-foreground/[0.055]"
        >
          <span className="text-wrap text-left">{title}</span>
        </Button>
      )}
    </div>
  );
};

FlashcardDeckTitle.Skeleton = function FlashcardDeckTitleSkeleton() {
  return (
    <div>
      <Skeleton className="h-12 w-64 rounded-lg" />
    </div>
  );
};
