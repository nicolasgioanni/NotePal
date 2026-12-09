// The graph of notes and the links between them, built from the Markdown of
// the notes already in the client cache (see lib/note-links.ts), so nothing
// extra is stored or fetched.

import type { Document } from "@/models/types";
import { linkedNoteIds } from "@/lib/note-links";

export type GraphNode = {
  id: string;
  title: string;
  icon: string | null;
  folderId: string | null;
  /** How many other notes it is linked with, in either direction. */
  degree: number;
};

/** A link between two notes. Each pair appears once, whichever way it points. */
export type GraphLink = { source: string; target: string };

export type NoteGraph = { nodes: GraphNode[]; links: GraphLink[] };

/** Every note that isn't in the trash, and the links between them. */
export const buildNoteGraph = (notes: Document[]): NoteGraph => {
  const live = notes.filter((note) => note.id && !note.deletedAt);
  const nodes = new Map<string, GraphNode>(
    live.map((note) => [
      note.id!,
      {
        id: note.id!,
        title: note.title?.trim() || "Untitled",
        icon: note.icon ?? null,
        folderId: note.parentFolderId ?? null,
        degree: 0,
      },
    ])
  );

  const seen = new Set<string>();
  const links: GraphLink[] = [];
  for (const note of live) {
    // Cheap check first, so notes without links skip the regex scan.
    if (!note.markdown?.includes("](/documents/")) continue;
    for (const target of linkedNoteIds(note.markdown)) {
      const source = note.id!;
      if (target === source || !nodes.has(target)) continue;
      const pair = source < target ? `${source} ${target}` : `${target} ${source}`;
      if (seen.has(pair)) continue;
      seen.add(pair);
      links.push({ source, target });
      nodes.get(source)!.degree += 1;
      nodes.get(target)!.degree += 1;
    }
  }

  return { nodes: [...nodes.values()], links };
};

/** The graph without the notes that have no links. */
export const withoutUnlinked = (graph: NoteGraph): NoteGraph => ({
  nodes: graph.nodes.filter((node) => node.degree > 0),
  links: graph.links,
});

/** One note with the notes it links to and the notes that link to it. */
export const localGraph = (graph: NoteGraph, noteId: string): NoteGraph => {
  const ids = new Set([noteId]);
  for (const link of graph.links) {
    if (link.source === noteId) ids.add(link.target);
    if (link.target === noteId) ids.add(link.source);
  }
  return {
    nodes: graph.nodes.filter((node) => ids.has(node.id)),
    links: graph.links.filter(
      (link) => ids.has(link.source) && ids.has(link.target)
    ),
  };
};

// Folder colours that read on both the light and the dark background.
const FOLDER_COLORS = [
  "#3b8fe0",
  "#e0733b",
  "#3fae7c",
  "#a06bd8",
  "#d6a02a",
  "#dc5f96",
  "#3aaebb",
  "#8f9a3c",
];

/** A colour for each folder, in the order given (repeating after eight). */
export const folderColors = (folderIds: string[]) =>
  new Map(
    folderIds.map((id, index) => [
      id,
      FOLDER_COLORS[index % FOLDER_COLORS.length],
    ])
  );
