"use client";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

import { QuestionDialog } from "./question-dialog";

interface AddQuestionButtonProps {
  quizId: string;
}

export const AddQuestionButton = ({ quizId }: AddQuestionButtonProps) => (
  <QuestionDialog
    quizId={quizId}
    trigger={
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-x-1 px-2 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
      >
        <Plus className="h-4 w-4" />
        Add question
      </Button>
    }
  />
);
