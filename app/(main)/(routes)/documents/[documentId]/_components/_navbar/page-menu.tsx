"use client";

import { useState } from "react";
import {
  Download,
  FileText,
  FileType,
  MoreHorizontal,
  Printer,
  Waypoints,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  exportNoteMarkdown,
  exportNotePdf,
  exportNoteWord,
} from "@/lib/export/note";
import { Document } from "@/models/types";
import { LocalGraph } from "../local-graph";

interface PageMenuProps {
  note: Document;
}

/** The note's "..." menu in the top bar. */
export const PageMenu = ({ note }: PageMenuProps) => {
  const [exporting, setExporting] = useState(false);
  const [graphOpen, setGraphOpen] = useState(false);

  const exportWord = async () => {
    if (exporting) return;
    setExporting(true);
    await exportNoteWord(note);
    setExporting(false);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07] data-[state=open]:bg-foreground/[0.07] data-[state=open]:text-foreground"
          aria-label="Page menu"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-52"
      >
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() => setGraphOpen(true)}
        >
          <Waypoints className="mr-2 h-4 w-4 text-muted-foreground" />
          <span>Local graph</span>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="cursor-pointer">
            <Download className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Export</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-52">
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => exportNoteMarkdown(note)}
            >
              <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Markdown</span>
              <span className="ml-auto text-xs text-muted-foreground">.md</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={exportWord}
            >
              <FileType className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Word</span>
              <span className="ml-auto text-xs text-muted-foreground">.docx</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => exportNotePdf(note)}
            >
              <Printer className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>PDF</span>
              <span className="ml-auto text-xs text-muted-foreground">
                Save as PDF
              </span>
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
      {/* A dialog of its own, outside the menu's content, so it stays open
          when the menu closes. */}
      {note.id && (
        <LocalGraph
          noteId={note.id}
          open={graphOpen}
          onOpenChange={setGraphOpen}
        />
      )}
    </DropdownMenu>
  );
};
