"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteQuizResult } from "@/db/firebase/quiz-result";
import { PracticeQuizResult } from "@/models/types";
import { attemptDate } from "./attempts";

interface DeleteAttemptDialogProps {
  /** The attempt to delete; the dialog is open while this is set. */
  result?: PracticeQuizResult;
  onClose: () => void;
  onDeleted?: (result: PracticeQuizResult) => void;
}

/** Asks before deleting an attempt, then deletes it on the server. */
export const DeleteAttemptDialog = ({
  result,
  onClose,
  onDeleted,
}: DeleteAttemptDialogProps) => {
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    if (!result?.id) return;
    setDeleting(true);
    try {
      await deleteQuizResult(result.id);
      toast.success("Attempt deleted");
      onDeleted?.(result);
      onClose();
    } catch (error) {
      console.error("Failed to delete attempt", error);
      toast.error("Couldn't delete the attempt.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={!!result}
      onOpenChange={(open) => !open && !deleting && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this attempt?</AlertDialogTitle>
          <AlertDialogDescription>
            {result && <>Your attempt from {attemptDate(result.dateCreated)}, </>}
            with its answers and feedback, will be deleted for good. The quiz
            itself is not affected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={deleting}
            onClick={confirm}
          >
            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
