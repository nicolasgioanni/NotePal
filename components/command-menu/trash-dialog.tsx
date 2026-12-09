"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { TrashPanel } from "@/app/(main)/(routes)/_components/_sidebar/trash-button";

interface TrashDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * The sidebar's trash, in a dialog: "Go to Trash" in the command menu works
 * with the sidebar collapsed, and on a phone, where it is in a drawer.
 */
export const TrashDialog = ({ open, onClose }: TrashDialogProps) => (
  <Dialog
    open={open}
    onOpenChange={(isOpen) => !isOpen && onClose()}
  >
    <DialogContent className="flex h-[min(460px,calc(100vh-48px))] w-[calc(100vw-24px)] max-w-md flex-col gap-0 overflow-hidden p-0 [&>button]:hidden">
      <DialogTitle className="sr-only">Trash</DialogTitle>
      <DialogDescription className="sr-only">
        Restore or permanently delete what is in the trash.
      </DialogDescription>
      <TrashPanel onNavigate={onClose} />
    </DialogContent>
  </Dialog>
);
