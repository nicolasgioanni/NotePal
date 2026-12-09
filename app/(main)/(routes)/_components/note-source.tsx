"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, File, Folder as FolderIcon, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { ItemIcon } from "@/components/item-icon";
import { useAllDocuments, useAllFolders } from "@/hooks/use-live-data";
import { MAX_SOURCE_NOTES } from "@/lib/study-limits";
import { cn } from "@/lib/utils";
import { Document, Folder } from "@/models/types";

// The notes a quiz or flashcard deck is generated from: one note, several,
// or a whole folder with its subfolders. Shared by both create pages.

type FolderEntry = {
  folder: Folder;
  /** "Biology 101 / Week 1" */
  path: string;
  depth: number;
  /** Notes directly inside this folder. */
  notes: Document[];
  /** Ids of every note inside it, subfolders included. */
  noteIds: string[];
};

const byTitle = (a: { title: string }, b: { title: string }) =>
  a.title.localeCompare(b.title);

/** Folders with their paths and the notes inside them, outermost first. */
const buildTree = (documents: Document[], folders: Folder[]) => {
  const folderIds = new Set(folders.map((folder) => folder.id!));
  // A note whose folder isn't listed is shown with the loose notes.
  const parentOf = (item: { parentFolderId?: string | null }) =>
    item.parentFolderId && folderIds.has(item.parentFolderId)
      ? item.parentFolderId
      : null;

  const entries: FolderEntry[] = [];
  const visit = (parentId: string | null, parentPath: string, depth: number) => {
    const ids: string[] = [];
    // A folder nested this deep can only be a loop in the data.
    if (depth > 20) return ids;
    folders
      .filter((folder) => parentOf(folder) === parentId)
      .sort(byTitle)
      .forEach((folder) => {
        const path = parentPath ? `${parentPath} / ${folder.title}` : folder.title;
        const notes = documents
          .filter((note) => parentOf(note) === folder.id)
          .sort(byTitle);
        const entry: FolderEntry = { folder, path, depth, notes, noteIds: [] };
        entries.push(entry);
        entry.noteIds = [
          ...notes.map((note) => note.id!),
          ...visit(folder.id!, path, depth + 1),
        ];
        ids.push(...entry.noteIds);
      });
    return ids;
  };
  visit(null, "", 0);

  const looseNotes = documents.filter((note) => parentOf(note) === null).sort(byTitle);
  return { entries, looseNotes };
};

export const useNoteSource = () => {
  // ?note=<id> (the AI chat's follow-up buttons) or ?folder=<id> (the
  // sidebar's folder menu) decides until something is picked here.
  const params = useSearchParams();
  const linkedNoteId = params.get("note");
  const linkedFolderId = params.get("folder");
  const link = `${linkedFolderId}|${linkedNoteId}`;
  // Remembers which link it replaced, so opening the page again from
  // another folder's menu shows that folder.
  const [picked, setPicked] = useState<{ ids: string[]; link: string }>();

  const { documents } = useAllDocuments();
  const { folders } = useAllFolders();
  const { entries, looseNotes } = useMemo(
    () => buildTree(documents, folders),
    [documents, folders]
  );

  const linkedIds = linkedFolderId
    ? (entries.find((entry) => entry.folder.id === linkedFolderId)?.noteIds ?? [])
    : linkedNoteId
      ? [linkedNoteId]
      : [];
  const ids = picked?.link === link ? picked.ids : linkedIds;
  // Notes deleted since they were picked drop out.
  const notes = ids
    .map((id) => documents.find((note) => note.id === id))
    .filter((note): note is Document => !!note)
    .slice(0, MAX_SOURCE_NOTES);
  const selected = new Set(notes.map((note) => note.id!));

  // The selection counts as a folder when it is exactly that folder's notes.
  const folderEntry =
    notes.length > 1
      ? entries.find(
          (entry) =>
            entry.noteIds.length === notes.length &&
            entry.noteIds.every((id) => selected.has(id))
        )
      : undefined;

  return {
    notes,
    selected,
    folderEntry,
    entries,
    looseNotes,
    setIds: (next: string[]) => setPicked({ ids: next, link }),
    /** What the generate routes take, without the quantity options. */
    payload:
      notes.length === 1
        ? { type: "note", noteId: notes[0].id }
        : {
            type: "notes",
            noteIds: notes.map((note) => note.id),
            folderId: folderEntry?.folder.id,
          },
  };
};

type NoteSource = ReturnType<typeof useNoteSource>;

const countLabel = (count: number) => `${count} note${count === 1 ? "" : "s"}`;

/** The checkbox drawn on each row of the picker. */
const Mark = ({ state }: { state: "all" | "some" | "none" }) => (
  <span
    aria-hidden
    className={cn(
      "mr-2 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-input",
      state !== "none" && "border-brand bg-brand text-white"
    )}
  >
    {state === "all" && <Check className="!h-3 !w-3" />}
    {state === "some" && <Minus className="!h-3 !w-3" />}
  </span>
);

/** The button showing what is selected, and the dialog it opens. */
export const NoteSourcePicker = ({
  source,
  disabled,
}: {
  source: NoteSource;
  disabled?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const { notes, selected, folderEntry, entries, looseNotes } = source;

  const change = (ids: string[]) => {
    if (ids.length > MAX_SOURCE_NOTES) {
      toast.error(`Select at most ${MAX_SOURCE_NOTES} notes.`);
      return;
    }
    source.setIds(ids);
  };
  const current = () => notes.map((note) => note.id!);

  const toggleNote = (id: string) =>
    change(
      selected.has(id) ? current().filter((other) => other !== id) : [...current(), id]
    );

  const folderState = (entry: FolderEntry) => {
    const count = entry.noteIds.filter((id) => selected.has(id)).length;
    return count === 0 ? "none" : count === entry.noteIds.length ? "all" : "some";
  };

  const toggleFolder = (entry: FolderEntry) => {
    const inside = new Set(entry.noteIds);
    const others = current().filter((id) => !inside.has(id));
    change(folderState(entry) === "all" ? others : [...others, ...entry.noteIds]);
  };

  const noteRow = (note: Document, path?: string) => (
    <CommandItem
      key={note.id}
      // The folder path is part of the value, so searching for a folder
      // also lists its notes.
      value={`${note.id}-${note.title} ${path ?? ""}`}
      title={note.title}
      onSelect={() => toggleNote(note.id!)}
      className="cursor-pointer"
    >
      <Mark state={selected.has(note.id!) ? "all" : "none"} />
      <ItemIcon
        icon={note.icon}
        fallback={File}
        className="mr-2"
      />
      <span className="truncate">{note.title}</span>
    </CommandItem>
  );

  const folders = entries.filter((entry) => entry.noteIds.length > 0);

  return (
    <>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
      >
        <CommandInput placeholder="Search notes and folders..." />
        <CommandList>
          <CommandEmpty>No results found</CommandEmpty>
          {folders.length > 0 && (
            <CommandGroup heading="Folders, with their subfolders">
              {folders.map((entry) => (
                <CommandItem
                  key={entry.folder.id}
                  value={`folder-${entry.folder.id}-${entry.path}`}
                  title={entry.path}
                  onSelect={() => toggleFolder(entry)}
                  className="cursor-pointer"
                >
                  <Mark state={folderState(entry)} />
                  <ItemIcon
                    icon={entry.folder.icon}
                    fallback={FolderIcon}
                    className="mr-2"
                  />
                  <span className="truncate">{entry.path}</span>
                  <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">
                    {countLabel(entry.noteIds.length)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {looseNotes.length > 0 && (
            <CommandGroup heading={folders.length ? "Notes without a folder" : "Notes"}>
              {looseNotes.map((note) => noteRow(note))}
            </CommandGroup>
          )}
          {entries
            .filter((entry) => entry.notes.length > 0)
            .map((entry) => (
              <CommandGroup
                key={entry.folder.id}
                heading={entry.path}
              >
                {entry.notes.map((note) => noteRow(note, entry.path))}
              </CommandGroup>
            ))}
        </CommandList>
        <div className="flex items-center gap-x-2 border-t px-3 py-2">
          <span className="mr-auto text-sm text-muted-foreground">
            {notes.length === 0
              ? `Select up to ${MAX_SOURCE_NOTES} notes`
              : `${countLabel(notes.length)} selected`}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={notes.length === 0}
            onClick={() => change([])}
          >
            Clear
          </Button>
          <Button
            size="sm"
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </div>
      </CommandDialog>
      <Button
        variant="ghost"
        className="h-24 w-full rounded-lg border border-dashed border-input bg-sidebar/60 text-muted-foreground hover:bg-sidebar"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {notes.length === 0 ? (
          <div className="flex items-center justify-center gap-x-2">
            <Plus className="h-4 w-4" />
            <span className="text-sm">Select notes or a folder</span>
          </div>
        ) : notes.length === 1 ? (
          <div className="flex items-center justify-center gap-x-2">
            <ItemIcon
              icon={notes[0].icon}
              fallback={File}
              size={16}
              className="text-current"
            />
            <span className="text-sm font-medium text-foreground">
              {notes[0].title}
            </span>
          </div>
        ) : (
          <div className="flex min-w-0 max-w-full flex-col items-center gap-y-1">
            <div className="flex max-w-full items-center justify-center gap-x-2">
              {folderEntry && (
                <ItemIcon
                  icon={folderEntry.folder.icon}
                  fallback={FolderIcon}
                  size={16}
                  className="text-current"
                />
              )}
              <span className="truncate text-sm font-medium text-foreground">
                {folderEntry ? folderEntry.folder.title : countLabel(notes.length)}
              </span>
              {folderEntry && (
                <span className="shrink-0 text-sm">{countLabel(notes.length)}</span>
              )}
            </div>
            <span className="max-w-full truncate text-xs">
              {notes.map((note) => note.title).join(", ")}
            </span>
          </div>
        )}
      </Button>
    </>
  );
};
