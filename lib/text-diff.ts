// A small line and word diff, for showing a proposed note edit in the chat.
// The inputs are a few lines each, so a plain longest-common-subsequence
// table is enough.

export type DiffPart = { text: string; changed: boolean };
export type DiffLine = {
  type: "same" | "removed" | "added";
  parts: DiffPart[];
};

type Op<T> = { type: "same" | "removed" | "added"; value: T };

/** Above this many table cells, everything is shown as replaced. */
const MAX_CELLS = 1_000_000;

function diff<T>(a: T[], b: T[]): Op<T>[] {
  const removed = a.map((value) => ({ type: "removed" as const, value }));
  const added = b.map((value) => ({ type: "added" as const, value }));
  if (a.length * b.length > MAX_CELLS) return [...removed, ...added];

  // lengths[i][j]: longest common subsequence of a[i..] and b[j..].
  const width = b.length + 1;
  const lengths = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i * width + j] =
        a[i] === b[j]
          ? lengths[(i + 1) * width + j + 1] + 1
          : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }

  const ops: Op<T>[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ops.push({ type: "same", value: a[i] });
      i++;
      j++;
    } else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) {
      ops.push(removed[i++]);
    } else {
      ops.push(added[j++]);
    }
  }
  return [...ops, ...removed.slice(i), ...added.slice(j)];
}

/** Words, runs of spaces, line breaks and single punctuation marks. */
const tokens = (text: string) =>
  text.match(/\n|[^\S\n]+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];

const isWord = (token: string) => /\S/.test(token);

/** Pieces of one side of a change, split back into its lines. */
const toLines = (pieces: DiffPart[]) => {
  const lines: DiffPart[][] = [[]];
  for (const piece of pieces) {
    const line = lines[lines.length - 1];
    const last = line[line.length - 1];
    if (piece.text === "\n") lines.push([]);
    else if (last && last.changed === piece.changed) last.text += piece.text;
    else line.push({ ...piece });
  }
  return lines;
};

/**
 * Lines that were replaced by other lines, with the words that differ marked.
 * If the two have little in common, nothing is marked: the whole lines are
 * already shown as removed and added.
 */
function changedLines(before: string[], after: string[]): DiffLine[] {
  const plain = (type: "removed" | "added") => (text: string) => ({
    type,
    parts: [{ text, changed: false }],
  });
  const ops = diff(tokens(before.join("\n")), tokens(after.join("\n")));
  const words = (type: Op<string>["type"]) =>
    ops.filter((op) => op.type === type && isWord(op.value)).length;
  const kept = words("same");
  const similar =
    kept / Math.max(1, kept + Math.max(words("removed"), words("added")));
  if (before.length === 0 || after.length === 0 || similar < 0.4) {
    return [...before.map(plain("removed")), ...after.map(plain("added"))];
  }

  const side = (type: "removed" | "added") => {
    const pieces = ops
      .filter((op) => op.type === "same" || op.type === type)
      .map((op) => ({ text: op.value, changed: op.type === type }));
    // A space between two changed words is marked with them.
    pieces.forEach((piece, index) => {
      if (
        !isWord(piece.text) &&
        piece.text !== "\n" &&
        pieces[index - 1]?.changed &&
        pieces[index + 1]?.changed
      ) {
        piece.changed = true;
      }
    });
    return toLines(pieces).map((parts) => ({ type, parts }));
  };
  const [was, now] = [side("removed"), side("added")];
  // Line for line when they pair up, so each change reads on its own.
  return was.length === now.length
    ? was.flatMap((line, index) => [line, now[index]])
    : [...was, ...now];
}

/** The lines of `before` and `after` as one diff, removed lines first. */
export function diffLines(before: string, after: string): DiffLine[] {
  const lines: DiffLine[] = [];
  let removed: string[] = [];
  let added: string[] = [];
  const flush = () => {
    if (removed.length || added.length) {
      lines.push(...changedLines(removed, added));
    }
    removed = [];
    added = [];
  };
  // An empty side has no lines (rather than one empty line).
  const split = (text: string) => (text === "" ? [] : text.split("\n"));
  for (const op of diff(split(before), split(after))) {
    if (op.type === "removed") removed.push(op.value);
    else if (op.type === "added") added.push(op.value);
    else {
      flush();
      lines.push({ type: "same", parts: [{ text: op.value, changed: false }] });
    }
  }
  flush();
  return lines;
}
