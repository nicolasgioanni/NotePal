"use client";

import { FlashcardDeck } from "@/models/types";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { AddFlashcardDialog } from "./add-flashcard-dialog";

interface AddFlashcardButtonProps {
  initialData: FlashcardDeck;
}

export const AddFlashcardButton = ({
  initialData,
}: AddFlashcardButtonProps) => {
  const button = (
    <Button
      variant="ghost"
      size="hug"
      className="h-6 w-6 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
    >
      <Plus className="h-4 w-4" />
    </Button>
  );

  return (
    <AddFlashcardDialog
      initialData={initialData}
      button={button}
    />
  );
};
