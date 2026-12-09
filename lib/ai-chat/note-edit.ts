import type { NoteEditHunk } from "@/models/types";

// How the workspace chat changes existing text. The model sends find/replace
// pairs; they are turned into hunks of whole lines, which is what the chat
// shows as a diff and what is applied if the user accepts. A hunk only
// applies while its "before" lines are still in the note exactly once, so a
// note that was edited in that place since is never overwritten.

export type FindReplace = { find: string; replace: string };

/** Where `needle` is in `text` if it's there exactly once: -1 none, -2 several. */
const findOnce = (text: string, needle: string) => {
  const at = text.indexOf(needle);
  if (at === -1) return -1;
  return text.indexOf(needle, at + 1) === -1 ? at : -2;
};

/** Checks the model's edits against the note and widens them to whole lines. */
export function buildHunks(
  markdown: string,
  edits: FindReplace[]
): { hunks: NoteEditHunk[] } | { error: string } {
  const placed: { start: number; end: number; replace: string; n: number }[] =
    [];
  for (const [index, { find, replace }] of edits.entries()) {
    const n = index + 1;
    if (!find) return { error: `Edit ${n}: "find" is empty.` };
    if (find === replace) continue;
    const start = findOnce(markdown, find);
    if (start === -1) {
      return {
        error: `Edit ${n}: the "find" text is not in the note. Copy it exactly from the note, including punctuation and Markdown syntax.`,
      };
    }
    if (start === -2) {
      return {
        error: `Edit ${n}: the "find" text appears more than once in the note. Include more of the surrounding text so it matches one place.`,
      };
    }
    placed.push({ start, end: start + find.length, replace, n });
  }
  placed.sort((a, b) => a.start - b.start);
  for (let i = 1; i < placed.length; i++) {
    if (placed[i].start < placed[i - 1].end) {
      return {
        error: `Edits ${placed[i - 1].n} and ${placed[i].n} overlap. Combine them into one edit.`,
      };
    }
  }

  // Edits on the same or neighbouring lines become one hunk.
  const groups: { start: number; end: number; edits: typeof placed }[] = [];
  for (const edit of placed) {
    const start = markdown.lastIndexOf("\n", edit.start - 1) + 1;
    const newline = markdown.indexOf("\n", edit.end);
    const end = newline === -1 ? markdown.length : newline;
    const last = groups[groups.length - 1];
    if (last && start <= last.end + 1) {
      last.end = Math.max(last.end, end);
      last.edits.push(edit);
    } else {
      groups.push({ start, end, edits: [edit] });
    }
  }

  const hunks = groups
    .map((group) => {
      let after = "";
      let from = group.start;
      for (const edit of group.edits) {
        after += markdown.slice(from, edit.start) + edit.replace;
        from = edit.end;
      }
      after += markdown.slice(from, group.end);
      return { before: markdown.slice(group.start, group.end), after };
    })
    .filter((hunk) => hunk.before !== hunk.after);

  return hunks.length > 0
    ? { hunks }
    : { error: "These edits don't change anything." };
}

/**
 * The note with the hunks applied, or null if any hunk's lines are no longer
 * in the note exactly once (it was edited there after the proposal).
 */
export function applyHunks(markdown: string, hunks: NoteEditHunk[]) {
  // All places are found in the note as it is, before anything is replaced.
  const placed = hunks.map((hunk) => ({
    start: findOnce(markdown, hunk.before),
    hunk,
  }));
  if (placed.some(({ start, hunk }) => start < 0 || !hunk.before)) return null;
  placed.sort((a, b) => a.start - b.start);

  let result = "";
  let from = 0;
  for (const { start, hunk } of placed) {
    if (start < from) return null;
    result += markdown.slice(from, start) + hunk.after;
    from = start + hunk.before.length;
  }
  return result + markdown.slice(from);
}
