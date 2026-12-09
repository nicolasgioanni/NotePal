"use client";

import { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NoteGraphView } from "@/components/note-graph/note-graph";
import { useAllDocuments } from "@/hooks/use-live-data";
import { buildNoteGraph, localGraph } from "@/lib/note-graph";

interface LocalGraphProps {
  noteId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A note's own graph: the notes it links to and the notes that link to it. */
export const LocalGraph = ({ noteId, open, onOpenChange }: LocalGraphProps) => {
  const { documents } = useAllDocuments();
  const graph = useMemo(
    () => (open ? localGraph(buildNoteGraph(documents), noteId) : null),
    [open, documents, noteId]
  );

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="max-w-2xl gap-3 p-4 max-sm:max-w-[calc(100vw-1.5rem)]">
        <DialogHeader>
          <DialogTitle className="text-base">Local graph</DialogTitle>
          <DialogDescription>
            {graph && graph.nodes.length > 1
              ? "This note, the notes it links to and the notes that link to it."
              : "This note has no links yet. To link to another note, type [[ or @ and pick it."}
          </DialogDescription>
        </DialogHeader>
        <div className="relative h-[min(26rem,60vh)] overflow-hidden rounded-lg bg-background">
          {graph && (
            <NoteGraphView
              graph={graph}
              focusId={noteId}
              onOpen={() => onOpenChange(false)}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
