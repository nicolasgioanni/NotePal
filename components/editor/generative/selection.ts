import type { EditorInstance } from "novel";
import { DOMParser, Fragment, type Node } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";

/** How much of the note on each side of the selection the AI gets to read. */
const CONTEXT_CHARS = 1200;
/** Stands in for an inline node (a page link, a line break) in a block's text. */
const LEAF = "￼";

const isLetter = (char: string | undefined) =>
  !!char && /[\p{L}\p{N}\p{M}_]/u.test(char);

/** Whether the character at `i` is part of a word. An apostrophe is, between letters. */
const inWord = (text: string, i: number) =>
  isLetter(text[i]) ||
  (/['’]/.test(text[i] ?? "") && isLetter(text[i - 1]) && isLetter(text[i + 1]));

const isProse = (node: Node) => node.isTextblock && !node.type.spec.code;

/** A block's text, one character per document position inside it. */
const blockText = (node: Node) =>
  node.textBetween(0, node.content.size, undefined, LEAF);

/**
 * The range the AI should work on for a selection: the same text, with the
 * spaces at either end left out and a word cut by either end taken whole.
 * A selection dragged from "wn fox jum" in "brown fox jumps" becomes
 * "brown fox jumps", so a rewrite can't leave half a word behind.
 */
export function wholeWordRange(doc: Node, from: number, to: number) {
  const original = { from, to };

  // An end sitting on a block boundary belongs to the block the text is in:
  // a triple click ends at the start of the next paragraph.
  let $from = doc.resolve(from);
  let $to = doc.resolve(to);
  if ($to.depth > 0 && $to.parentOffset === 0) {
    const previous = Selection.findFrom(doc.resolve($to.before()), -1, true);
    if (previous && previous.to > from) $to = previous.$to;
  }
  if ($from.depth > 0 && $from.parentOffset === $from.parent.content.size) {
    const next = Selection.findFrom(doc.resolve($from.after()), 1, true);
    if (next && next.from < $to.pos) $from = next.$from;
  }
  from = $from.pos;
  to = $to.pos;

  if (!isProse($from.parent) || !isProse($to.parent)) return { from, to };
  const startText = blockText($from.parent);
  const endText = blockText($to.parent);
  if (
    startText.length !== $from.parent.content.size ||
    endText.length !== $to.parent.content.size
  ) {
    return { from, to };
  }
  let start = $from.parentOffset;
  let end = $to.parentOffset;

  while (from < to && /\s/.test(startText[start] ?? "")) {
    from++;
    start++;
  }
  while (to > from && /\s/.test(endText[end - 1] ?? "")) {
    to--;
    end--;
  }
  // Nothing but spaces was selected: leave it alone.
  if (from === to) return original;

  while (start > 0 && inWord(startText, start - 1) && inWord(startText, start)) {
    from--;
    start--;
  }
  while (
    end < endText.length &&
    inWord(endText, end - 1) &&
    inWord(endText, end)
  ) {
    to++;
    end++;
  }
  return { from, to };
}

/**
 * The whole sentences a range touches, within the blocks it starts and ends
 * in. The AI rewrites these rather than the selected words alone: asked for
 * a few words from the middle of a sentence, it often returns something that
 * no longer joins up with the words on either side.
 */
export function sentenceRange(doc: Node, from: number, to: number) {
  const $from = doc.resolve(from);
  const $to = doc.resolve(to);
  if (!isProse($from.parent) || !isProse($to.parent)) return { from, to };
  const startText = blockText($from.parent);
  const endText = blockText($to.parent);
  if (
    startText.length !== $from.parent.content.size ||
    endText.length !== $to.parent.content.size
  ) {
    return { from, to };
  }

  // A sentence starts after closing punctuation and a space...
  let start = 0;
  for (const found of startText.matchAll(/[.!?…]+["'”’)\]]*\s+/g)) {
    const next = found.index + found[0].length;
    if (next > $from.parentOffset) break;
    start = next;
  }
  // ...and ends with the next closing punctuation, or with the block.
  let end = endText.length;
  for (const found of endText.matchAll(/[.!?…]+["'”’)\]]*(?=\s|$)/g)) {
    const stop = found.index + found[0].length;
    if (stop >= $to.parentOffset) {
      end = stop;
      break;
    }
  }
  return {
    from: Math.min(from, $from.start() + start),
    to: Math.max(to, $to.start() + end),
  };
}

export type SelectionRequest = {
  /** The text to rewrite, as Markdown: the sentences the selection is in. */
  prompt: string;
  /** The selected words, when they are only part of that text. */
  focus?: string;
  /** The note's text just before and just after the text to rewrite. */
  before: string;
  after: string;
  /** The text is part of one block, so its replacement must be too. */
  inline: boolean;
  /** Where the text to rewrite is in the note. */
  range: { from: number; to: number };
};

/** What the AI is sent about the current selection. */
export function readSelection(editor: EditorInstance): SelectionRequest {
  const { doc, selection, schema } = editor.state;
  const range = sentenceRange(doc, selection.from, selection.to);
  const $from = doc.resolve(range.from);
  const $to = doc.resolve(range.to);

  // Text inside one block is replaced by text, whatever the block is (a
  // heading stays a heading). A whole paragraph outside lists and quotes
  // can become other blocks.
  const wholeParagraph =
    $from.depth === 1 &&
    $from.parent.type.name === "paragraph" &&
    $from.parentOffset === 0 &&
    $to.parentOffset === $to.parent.content.size;
  const inline =
    $from.sameParent($to) && $from.parent.isTextblock && !wholeParagraph;

  // For text inside one block, send the text alone: the slice would bring
  // the list item or heading around it, and the AI would write one back.
  const content = inline
    ? Fragment.from(
        schema.nodes.paragraph.create(
          null,
          $from.parent.content.cut($from.parentOffset, $to.parentOffset)
        )
      )
    : doc.slice(range.from, range.to).content;

  const partial = range.from < selection.from || range.to > selection.to;
  return {
    prompt: editor.storage.markdown.serializer.serialize(content),
    focus: partial
      ? doc.textBetween(selection.from, selection.to, "\n", " ")
      : undefined,
    before: doc.textBetween(0, range.from, "\n", " ").slice(-CONTEXT_CHARS),
    after: doc
      .textBetween(range.to, doc.content.size, "\n", " ")
      .slice(0, CONTEXT_CHARS),
    inline,
    range,
  };
}

/** The note's text up to the end of the selection, for "Continue writing". */
export const textBeforeCursor = (editor: EditorInstance) => {
  const { doc, selection } = editor.state;
  return doc.textBetween(0, selection.to, "\n", " ").slice(-5000);
};

/**
 * Puts the AI's text in place of the text it rewrote, the way a paste would:
 * its first and last blocks join the text around the range instead of
 * splitting it, and text for the middle of a heading or list item lands
 * there as text even if the AI wrapped it in a heading or list of its own.
 */
export function replaceRange(
  editor: EditorInstance,
  text: string,
  { range: { from, to }, inline }: Pick<SelectionRequest, "range" | "inline">
) {
  let markdown = text.trim();
  // One run of text goes into the block, even if the AI wrote several lines.
  if (inline) markdown = markdown.replace(/\s*\n\s*/g, " ");

  const element = document.createElement("div");
  element.innerHTML = editor.storage.markdown.parser.parse(markdown);
  const slice = DOMParser.fromSchema(editor.schema).parseSlice(element);

  const tr = editor.state.tr.replaceRange(from, to, slice);
  // Leave the caret after the new text, which also closes the toolbar.
  tr.setSelection(Selection.near(tr.doc.resolve(tr.mapping.map(to)), -1));
  editor.view.dispatch(tr.scrollIntoView());
  editor.commands.focus();
}

/** Adds the AI's text as new blocks after the block the selection ends in. */
export function insertBelowSelection(editor: EditorInstance, text: string) {
  const { to, $to } = editor.state.selection;
  const position = $to.depth > 0 ? $to.after() : to;
  editor.chain().focus().insertContentAt(position, text.trim()).run();
}
