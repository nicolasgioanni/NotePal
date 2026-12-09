import { toast } from "sonner";
import { Document } from "@/models/types";
import { downloadBlob, exportFileName, noteToMarkdown } from "./file";

// Exporting one note, from its "..." menu or from the command menu.

const titleOf = (note: Document) => note.title?.trim() || "Untitled";

export const exportNoteMarkdown = (note: Document) => {
  const title = titleOf(note);
  downloadBlob(
    new Blob([noteToMarkdown(title, note.markdown ?? "")], {
      type: "text/markdown;charset=utf-8",
    }),
    exportFileName(title, "md")
  );
};

/** Built on the server, which keeps the Word library out of the browser. */
export const exportNoteWord = async (note: Document) => {
  if (!note.id) return;
  try {
    const response = await fetch(`/api/export/docx?id=${note.id}`);
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error);
    }
    downloadBlob(await response.blob(), exportFileName(titleOf(note), "docx"));
  } catch (error) {
    toast.error((error as Error).message || "Couldn't export the note.");
  }
};

/** The print view is only loaded when it's first used. */
export const exportNotePdf = async (note: Document) => {
  const title = titleOf(note);
  try {
    const { printNote } = await import("@/lib/export/print");
    printNote(title, note.markdown ?? "", exportFileName(title));
  } catch (error) {
    console.error("PDF export error:", error);
    toast.error("Couldn't export the note.");
  }
};
