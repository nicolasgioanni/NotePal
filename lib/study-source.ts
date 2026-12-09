import "server-only";

import { userRef } from "@/lib/firebase-admin";
import { MAX_SOURCE_NOTES } from "@/lib/study-limits";
import { Document, Folder } from "@/models/types";

/** Longest combined note text sent to the model (about 15k tokens). */
const MAX_COMBINED_LENGTH = 60_000;

export type NotesSource = {
  /** Every note under its title as a header, ready for the model. */
  material: string;
  noteCount: number;
  /** True when the notes were too long and each was cut to fit. */
  shortened: boolean;
  /** The folder the notes were picked as, if the client named one. */
  folder: { id: string; title: string } | null;
};

/**
 * How much of each note fits in `budget` characters. Short notes are kept
 * whole and the long ones share what is left equally, so one huge note
 * can't push the others out.
 */
export const fitLengths = (lengths: number[], budget: number) => {
  const fitted = [...lengths];
  // Shortest first: what a short note doesn't use goes to the longer ones.
  const order = lengths.map((_, index) => index).sort((a, b) => lengths[a] - lengths[b]);
  let left = budget;
  order.forEach((index, position) => {
    const share = Math.floor(left / (order.length - position));
    fitted[index] = Math.min(lengths[index], share);
    left -= fitted[index];
  });
  return fitted;
};

/** Cuts at the last line break before `length`, so no line ends mid-sentence. */
const cut = (text: string, length: number) => {
  if (text.length <= length) return text;
  const sliced = text.slice(0, length);
  const lineEnd = sliced.lastIndexOf("\n");
  return (lineEnd > length * 0.6 ? sliced.slice(0, lineEnd) : sliced).trimEnd() + "\n[…]";
};

/**
 * Loads the user's notes with these ids and joins them for the generators.
 * Notes that are missing, in the trash or empty are left out. Returns an
 * error message (for a 400) when the request can't be used.
 */
export async function loadNotesSource(
  userId: string,
  noteIds: unknown,
  folderId: unknown
): Promise<NotesSource | { error: string }> {
  if (
    !Array.isArray(noteIds) ||
    noteIds.length === 0 ||
    !noteIds.every((id) => typeof id === "string" && id && !id.includes("/"))
  ) {
    return { error: "Select at least one note." };
  }
  const ids = [...new Set(noteIds as string[])];
  if (ids.length > MAX_SOURCE_NOTES) {
    return { error: `Select at most ${MAX_SOURCE_NOTES} notes.` };
  }

  const user = userRef(userId);
  const documents = user.collection("documents");
  const snapshots = await user.firestore.getAll(
    ...ids.map((id) => documents.doc(id))
  );
  const notes = snapshots
    .filter((snapshot) => snapshot.exists)
    .map((snapshot) => snapshot.data() as Document)
    .filter((note) => !note.deletedAt && note.markdown?.trim());
  if (notes.length === 0) {
    return { error: "The selected notes are empty." };
  }

  let folder: NotesSource["folder"] = null;
  if (typeof folderId === "string" && folderId && !folderId.includes("/")) {
    const snapshot = await user.collection("folders").doc(folderId).get();
    const data = snapshot.data() as Folder | undefined;
    if (data && !data.deletedAt) folder = { id: folderId, title: data.title };
  }

  const headers = notes.map((note) => `# ${note.title || "Untitled"}\n\n`);
  const bodies = notes.map((note) => note.markdown.trim());
  const budget =
    MAX_COMBINED_LENGTH - headers.reduce((sum, header) => sum + header.length, 0);
  const lengths = fitLengths(
    bodies.map((body) => body.length),
    budget
  );
  const shortened = lengths.some((length, index) => length < bodies[index].length);

  const material = notes
    .map((_, index) => headers[index] + cut(bodies[index], lengths[index]))
    .join("\n\n---\n\n");

  return { material, noteCount: notes.length, shortened, folder };
}

/** Added to the system prompt so the result isn't all about the first note. */
export const spreadInstruction = (noteCount: number, items: string) =>
  noteCount > 1
    ? `The material is ${noteCount} separate notes, each starting with its title as a "# " header and separated by "---". Spread the ${items} across all of the notes, roughly in proportion to how much each one covers. Do not take them mostly from the first notes. A note marked […] was cut short; only use what is shown.`
    : "";
