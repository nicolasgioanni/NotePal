// Links between notes. In the editor a link is an inline "page link" node; in
// the stored Markdown it is an ordinary link to the note's URL:
//
//   [Cell Structure](/documents/<id>)
//
// so everything that reads the Markdown (AI chat, quiz and flashcard
// generation, copy/export) sees readable text, and backlinks can be found by
// scanning for the URL.

import type { Document } from "@/models/types";

const NOTE_PATH = /^\/documents\/([A-Za-z0-9_-]+)\/?$/;
const NOTE_LINK = /\]\(\/documents\/([A-Za-z0-9_-]+)\)/g;

export const noteHref = (id: string) => `/documents/${id}`;

/** The note id in a path like /documents/<id>, or null. */
export const noteIdFromPath = (path: string) => NOTE_PATH.exec(path)?.[1] ?? null;

/** The note id in a pasted NotePal URL (this site's, or a bare path), or null. */
export const noteIdFromUrl = (text: string) => {
  const value = text.trim();
  if (!value || /\s/.test(value)) return null;
  if (value.startsWith("/")) return noteIdFromPath(value);
  try {
    const url = new URL(value);
    if (url.origin !== window.location.origin) return null;
    return noteIdFromPath(url.pathname);
  } catch {
    return null;
  }
};

/** Ids of the notes that this Markdown links to. */
export const linkedNoteIds = (markdown: string) =>
  new Set(Array.from(markdown.matchAll(NOTE_LINK), (match) => match[1]));

/** The notes that link to `noteId`, newest first. */
export const backlinksTo = (noteId: string, notes: Document[]) =>
  notes
    .filter(
      (note) =>
        note.id !== noteId &&
        // Cheap check first, so most notes are skipped without a regex scan.
        note.markdown?.includes(noteHref(noteId)) &&
        linkedNoteIds(note.markdown).has(noteId)
    )
    .sort(newestFirst);

/** Firestore sends a Timestamp; optimistic items carry a Date. */
const millis = (value: unknown) => {
  if (value instanceof Date) return value.getTime();
  const timestamp = value as { toMillis?: () => number } | undefined;
  return timestamp?.toMillis?.() ?? 0;
};

export const newestFirst = (a: Document, b: Document) =>
  millis(b.createdAt) - millis(a.createdAt);

/**
 * How well `title` matches what was typed: higher is better, null is no
 * match. A prefix beats a word start, which beats a substring, which beats
 * the letters merely appearing in order ("clst" matches "Cell Structure").
 */
export const fuzzyScore = (title: string, query: string) => {
  const text = title.toLowerCase();
  const wanted = query.trim().toLowerCase();
  if (!wanted) return 0;

  const at = text.indexOf(wanted);
  if (at === 0) return 100;
  if (at > 0) return /[\s\-_/]/.test(text[at - 1]) ? 80 : 60;

  let from = 0;
  for (const char of wanted.replace(/\s+/g, "")) {
    from = text.indexOf(char, from) + 1;
    if (from === 0) return null;
  }
  return 20;
};
