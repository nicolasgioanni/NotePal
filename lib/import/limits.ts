// Shared by the import dialog (to reject files before uploading them) and
// the /api/import route (which enforces the same rules).

/**
 * Largest file that can be imported. Vercel rejects request bodies over
 * 4.5 MB before they reach the route, so the limit stays just under that.
 */
export const MAX_IMPORT_BYTES = 4 * 1024 * 1024;
export const MAX_IMPORT_LABEL = "4 MB";

export type ImportKind = "markdown" | "docx" | "pdf";

const KINDS: Record<string, ImportKind> = {
  md: "markdown",
  markdown: "markdown",
  txt: "markdown",
  docx: "docx",
  pdf: "pdf",
};

/** For the file picker's `accept` attribute. */
export const IMPORT_ACCEPT = Object.keys(KINDS)
  .map((ext) => `.${ext}`)
  .join(",");

export const fileExtension = (name: string) =>
  name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";

export const importKind = (name: string): ImportKind | undefined =>
  KINDS[fileExtension(name)];

/**
 * Why a file can't be imported, or null if it can. Checked in the browser
 * for instant feedback and again on the server.
 */
export const importProblem = (name: string, size: number): string | null => {
  if (!importKind(name)) {
    return fileExtension(name) === "doc"
      ? "Old .doc files aren't supported. Save it as .docx and try again."
      : "Unsupported file type. Use Markdown, text, .docx or PDF.";
  }
  if (size === 0) return "This file is empty.";
  if (size > MAX_IMPORT_BYTES) {
    return `Too large (${(size / 1024 / 1024).toFixed(1)} MB). The limit is ${MAX_IMPORT_LABEL}.`;
  }
  return null;
};
