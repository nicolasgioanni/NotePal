"use client";

import { Question } from "@/models/types";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";

import { QuestionDialog } from "./question-dialog";

interface EditQuestionButtonProps {
  quizId: string;
  question: Question;
}

export const EditQuestionButton = ({
  quizId,
  question,
}: EditQuestionButtonProps) => (
  <QuestionDialog
    quizId={quizId}
    question={question}
    trigger={
      <Button
        variant="ghost"
        size="hug"
        aria-label="Edit question"
        className="h-7 w-7 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
      >
        <Pencil className="h-4 w-4" />
      </Button>
    }
  />
);
