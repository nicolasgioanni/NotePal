import { create } from "zustand";
import type { Range } from "@tiptap/react";

// Shared between the editor extension (which lives outside React) and the
// React pieces of note linking.

interface PageLinkMenuState {
  open: boolean;
  /** What was typed after "@" or "[[". */
  query: string;
  /** The trigger and query in the document, replaced when a note is picked. */
  range: Range;
  /** Where the trigger is on screen, to position the menu. */
  clientRect: (() => DOMRect | null) | null;
}

export const usePageLinkMenu = create<PageLinkMenuState>(() => ({
  open: false,
  query: "",
  range: { from: 0, to: 0 },
  clientRect: null,
}));

/**
 * Set by the menu while it's open, so the editor can hand it arrow keys and
 * Enter. Returns true when it handled the key.
 */
export const menuKeyHandler: { current: ((event: KeyboardEvent) => boolean) | null } =
  { current: null };

/**
 * Latest known title of every note, by id (including notes deleted during
 * this session), kept up to date by the menu component.
 * The extension reads it where hooks can't reach: when writing Markdown (so a
 * saved link carries the note's current title) and when deciding whether a
 * pasted URL or a typed "@query" refers to a real note.
 */
export const noteTitles = new Map<string, string>();
