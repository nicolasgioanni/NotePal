"use client";

import { Flashcard } from "@/models/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useFlashcardMutations } from "@/hooks/use-mutations";

interface EditFlashcardButtonProps {
  deckId: string;
  flashcard: Flashcard;
}

export const EditFlashcardButton = ({
  deckId,
  flashcard,
}: EditFlashcardButtonProps) => {
  const [newFront, setNewFront] = useState(flashcard.front);
  const [newBack, setNewBack] = useState(flashcard.back);
  const [isOpen, setIsOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const { update, remove } = useFlashcardMutations(deckId);

  const handleEditFlashcard = () => {
    update({
      id: flashcard.id,
      front: newFront,
      back: newBack,
    });
    setIsOpen(false);
  };

  const handleDelete = () => {
    remove(flashcard.id);
    setIsOpen(false);
  };

  if (!isDesktop) {
    return (
      <Drawer
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <DrawerTrigger asChild>
          <Button
            variant="ghost"
            size="hug"
            className="h-7 w-7 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
          >
            <Pencil className="w-4 h-4" />
          </Button>
        </DrawerTrigger>

        <DrawerContent
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <DrawerHeader>
            <DrawerTitle>Edit flashcard</DrawerTitle>
            <DrawerDescription>
              Edit the front and back of this flashcard.
            </DrawerDescription>
          </DrawerHeader>
          <div className="grid gap-4 px-4">
            <div className="flex flex-col gap-y-1.5">
              <Label
                htmlFor="front"
                className="text-left"
              >
                Front
              </Label>
              <Textarea
                id="front"
                placeholder="eg. 'Spider-man's real name'"
                className="resize-none bg-transparent"
                value={newFront}
                onChange={(e) => {
                  setNewFront(e.target.value);
                }}
              />
            </div>
            <div className="flex flex-col gap-y-1.5">
              <Label
                htmlFor="back"
                className="text-left"
              >
                Back
              </Label>
              <Textarea
                id="back"
                placeholder="eg. 'Peter Parker'"
                className="resize-none bg-transparent"
                value={newBack}
                onChange={(e) => {
                  setNewBack(e.target.value);
                }}
              />
            </div>
          </div>
          <DrawerFooter className="w-full mt-3">
            <Button
              type="submit"
              variant="outline"
            className="w-full gap-x-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => {
                handleDelete();
              }}
            >
              Delete
            </Button>
            <Button
              type="submit"
              className="w-full gap-x-1.5"
              disabled={!newFront || !newBack}
              onClick={() => {
                handleEditFlashcard();
              }}
            >
              Save
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="hug"
          className="h-7 w-7 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
        >
          <Pencil className="w-4 h-4" />
        </Button>
      </DialogTrigger>

      <DialogContent
        className="sm:max-w-[425px]"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Edit flashcard</DialogTitle>
          <DialogDescription>
            Edit the front and back of this flashcard.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="flex flex-col gap-y-1.5">
            <Label
              htmlFor="front"
              className="text-left"
            >
              Front
            </Label>
            <Textarea
              id="front"
              placeholder="eg. 'Spider-man's real name'"
              className="resize-none bg-transparent"
              value={newFront}
              onChange={(e) => {
                setNewFront(e.target.value);
              }}
            />
          </div>
          <div className="flex flex-col gap-y-1.5">
            <Label
              htmlFor="back"
              className="text-left"
            >
              Back
            </Label>
            <Textarea
              id="back"
              placeholder="eg. 'Peter Parker'"
              className="resize-none bg-transparent"
              value={newBack}
              onChange={(e) => {
                setNewBack(e.target.value);
              }}
            />
          </div>
        </div>
        <DialogFooter className="w-full mt-3">
          <Button
            type="submit"
            variant="outline"
            className="w-full gap-x-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
              handleDelete();
            }}
          >
            Delete
          </Button>
          <Button
            type="submit"
            className="w-full gap-x-1.5"
            disabled={!newFront || !newBack}
            onClick={() => {
              handleEditFlashcard();
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
