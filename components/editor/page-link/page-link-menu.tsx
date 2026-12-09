"use client";

import { useEffect, useReducer, useState } from "react";
import { createPortal } from "react-dom";
import { File, Plus } from "lucide-react";
import { useEditor } from "novel";
import { ItemIcon } from "@/components/item-icon";
import { useAllDocuments } from "@/hooks/use-live-data";
import { reportGettingStarted } from "@/hooks/use-getting-started";
import { useCreateLinkedDocument } from "@/hooks/use-mutations";
import { fuzzyScore, newestFirst } from "@/lib/note-links";
import { cn } from "@/lib/utils";
import type { Document } from "@/models/types";
import { menuKeyHandler, noteTitles, usePageLinkMenu } from "./store";

const MAX_RESULTS = 8;
const MENU_WIDTH = 300;
// Tallest the menu gets, used to decide whether it fits below the cursor.
const MENU_HEIGHT = 330;

type Option =
  | { kind: "note"; note: Document }
  | { kind: "create"; title: string };

/**
 * The menu that opens when "@" or "[[" is typed: the user's notes, filtered
 * by what's typed and newest first, plus an option to create a note with
 * that name. Rendered inside the editor so it can reach the editor instance.
 */
export function PageLinkMenu({ currentNote }: { currentNote: Document }) {
  const { editor } = useEditor();
  const { open, query, range, clientRect } = usePageLinkMenu();
  const { documents } = useAllDocuments();
  const createLinkedDocument = useCreateLinkedDocument();

  // Keep the extension's title lookup current (see store.ts). Titles of
  // deleted notes stay, so their links keep the last name they had.
  useEffect(() => {
    documents.forEach((note) => noteTitles.set(note.id!, note.title));
  }, [documents]);

  const options = open ? buildOptions(documents, currentNote, query) : [];

  // The highlighted row; starts over at the top whenever the query changes.
  const [highlight, setHighlight] = useState({ query: "", index: 0 });
  const index =
    highlight.query === query ? Math.min(highlight.index, options.length - 1) : 0;

  const choose = (option: Option | undefined) => {
    if (!editor || !option) return;
    const link =
      option.kind === "note"
        ? { id: option.note.id!, label: option.note.title }
        : {
            id: createLinkedDocument(option.title, currentNote.parentFolderId),
            label: option.title,
          };
    if (!link.id) return;

    editor
      .chain()
      .focus()
      .insertContentAt(range, [
        { type: "pageLink", attrs: link },
        { type: "text", text: " " },
      ])
      .run();
    reportGettingStarted("link-note");
  };

  // Arrow keys and Enter arrive from the editor, which keeps focus.
  useEffect(() => {
    if (!open) return;
    menuKeyHandler.current = (event) => {
      if (options.length === 0) return false;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setHighlight({
          query,
          index: (index + step + options.length) % options.length,
        });
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        choose(options[index]);
        return true;
      }
      return false;
    };
    return () => {
      menuKeyHandler.current = null;
    };
  });

  // Follow the cursor when the page scrolls or resizes.
  const [, reposition] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open]);

  const anchor = open ? clientRect?.() : null;
  if (!anchor) return null;

  const fitsBelow = anchor.bottom + MENU_HEIGHT < window.innerHeight;
  const position = {
    left: Math.max(8, Math.min(anchor.left, window.innerWidth - MENU_WIDTH - 8)),
    ...(fitsBelow
      ? { top: anchor.bottom + 6 }
      : { bottom: window.innerHeight - anchor.top + 6 }),
  };

  return createPortal(
    <div
      role="listbox"
      aria-label="Link to note"
      style={{ ...position, width: MENU_WIDTH }}
      // Keep focus (and the selection) in the editor when the menu is clicked.
      onMouseDown={(event) => event.preventDefault()}
      className="fixed z-50 max-h-[330px] overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-popover"
    >
      <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
        Link to note
      </p>
      {options.length === 0 && (
        <p className="px-2 pb-1.5 text-sm text-muted-foreground">
          No other notes yet. Type a name to create one.
        </p>
      )}
      {options.map((option, i) => (
        <button
          key={option.kind === "note" ? option.note.id : "create"}
          type="button"
          role="option"
          aria-selected={i === index}
          ref={i === index ? scrollIntoView : undefined}
          onMouseMove={() => i !== index && setHighlight({ query, index: i })}
          onClick={() => choose(option)}
          className={cn(
            "flex min-h-8 w-full items-center gap-x-2.5 rounded-[5px] px-2 py-1 text-left text-sm",
            i === index && "bg-accent"
          )}
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground">
            {option.kind === "create" ? (
              <Plus
                size={18}
                strokeWidth={1.75}
              />
            ) : (
              <ItemIcon
                icon={option.note.icon}
                fallback={File}
              />
            )}
          </span>
          {option.kind === "create" ? (
            <span className="truncate">
              <span className="text-muted-foreground">Create new note </span>
              &ldquo;{option.title}&rdquo;
            </span>
          ) : (
            <span className="truncate">{option.note.title || "Untitled"}</span>
          )}
        </button>
      ))}
    </div>,
    document.body
  );
}

const scrollIntoView = (element: HTMLElement | null) =>
  element?.scrollIntoView({ block: "nearest" });

function buildOptions(
  notes: Document[],
  currentNote: Document,
  query: string
): Option[] {
  const title = query.trim();

  const matches = notes
    .filter((note) => note.id !== currentNote.id)
    .map((note) => ({ note, score: fuzzyScore(note.title, title) }))
    .filter((match) => match.score !== null)
    .sort((a, b) => b.score! - a.score! || newestFirst(a.note, b.note))
    .slice(0, MAX_RESULTS)
    .map(({ note }): Option => ({ kind: "note", note }));

  const exists = notes.some(
    (note) => note.title.trim().toLowerCase() === title.toLowerCase()
  );
  return title && !exists ? [...matches, { kind: "create", title }] : matches;
}
