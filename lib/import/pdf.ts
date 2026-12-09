import "server-only";

import { extractTextItems } from "unpdf";
import { ImportError } from "./errors";

// PDFs store positioned glyphs, not paragraphs or headings, so structure is
// rebuilt from geometry: text on one baseline is a line, a font larger than
// the body is a heading, a bigger gap than usual (or a line that stops
// short) ends a paragraph, and indented runs of short blocks are a list.
// It's a best effort; "Clean up with AI" in the import dialog goes further.

interface Line {
  text: string;
  size: number;
  /** Left edge, baseline and right edge, in PDF points. */
  x: number;
  y: number;
  endX: number;
  page: number;
}

interface Block {
  kind: "heading" | "text" | "bullet" | "number";
  /** Markdown marker written before the text ("## ", "- ", "3. "). */
  prefix: string;
  text: string;
  x: number;
}

const BULLET = /^[•◦▪■●○‣∙·–-]\s+/;
const NUMBERED = /^(\d{1,3})[.)]\s+/;
const PAGE_NUMBER = /^(page\s+)?\d+(\s*(of|\/)\s*\d+)?$/i;

/** Rounded so sizes like 11.96 and 12.04 count as the same font size. */
const roundSize = (size: number) => Math.round(size * 2) / 2;

/** The value with the highest total weight. */
const mostCommon = (weights: Map<number, number>) =>
  [...weights].sort((a, b) => b[1] - a[1])[0]?.[0];

const tally = (weights: Map<number, number>, value: number, weight: number) =>
  weights.set(value, (weights.get(value) ?? 0) + weight);

/** Keeps characters that mean something in Markdown as plain text. */
const escapeMarkdown = (text: string) => text.replace(/([\\`*_[\]])/g, "\\$1");

/** Groups each page's text items into lines, top to bottom. */
async function readLines(data: Uint8Array) {
  const { items: pages } = await extractTextItems(data).catch(() => {
    throw new ImportError(
      "Couldn't read this PDF. It may be damaged or password-protected."
    );
  });

  const lines: Line[] = [];

  pages.forEach((items, page) => {
    let current: Line | undefined;
    // Characters per font size, to pick the line's main size.
    let sizes = new Map<number, number>();

    const finish = () => {
      if (!current) return;
      current.text = current.text.replace(/\s+/g, " ").trim();
      current.size = mostCommon(sizes) ?? current.size;
      if (current.text) lines.push(current);
      current = undefined;
      sizes = new Map();
    };

    for (const item of items) {
      if (!item.str) {
        if (item.hasEOL) finish();
        continue;
      }
      const size = roundSize(item.fontSize || item.height || 0);

      if (current && Math.abs(item.y - current.y) > Math.max(size, 4) * 0.5) {
        finish();
      }
      if (!current) {
        current = { text: "", size, x: item.x, y: item.y, endX: item.x, page };
      } else if (
        item.x - current.endX > size * 0.2 &&
        !current.text.endsWith(" ") &&
        !item.str.startsWith(" ")
      ) {
        // Words drawn separately, with no space character between them.
        current.text += " ";
      }
      current.text += item.str;
      current.endX = item.x + item.width;
      if (item.str.trim()) tally(sizes, size, item.str.trim().length);
      if (item.hasEOL) finish();
    }
    finish();
  });

  // Running headers and footers sit at the same height on most pages
  // (ignoring digits, so "3 / 12" matches "4 / 12"). Page numbers alone
  // at the top or bottom of a page go too.
  const where = (line: Line) =>
    `${Math.round(line.y)}|${line.text.replace(/\d+/g, "#")}`;
  const repeats = new Map<string, number>();
  for (const line of lines) {
    repeats.set(where(line), (repeats.get(where(line)) ?? 0) + 1);
  }
  const enough = Math.max(2, Math.ceil(pages.length / 2));

  return lines.filter((line, i) => {
    if (repeats.get(where(line))! >= enough) return false;
    const edge = lines[i - 1]?.page !== line.page || lines[i + 1]?.page !== line.page;
    return !(edge && PAGE_NUMBER.test(line.text));
  });
}

export async function pdfToMarkdown(data: Uint8Array): Promise<string> {
  const lines = await readLines(data);
  if (lines.length === 0) {
    throw new ImportError(
      "No text found in this PDF. Scanned PDFs (images of pages) can't be imported."
    );
  }

  // The body font is the size most of the text is set in.
  const sizes = new Map<number, number>();
  for (const line of lines) tally(sizes, line.size, line.text.length);
  const bodySize = mostCommon(sizes)!;

  // Larger sizes become headings: the largest is #, then ##, then ###.
  const headingSizes = [...sizes.keys()]
    .filter((size) => size >= bodySize * 1.15)
    .sort((a, b) => b - a);
  const headingLevel = (line: Line) => {
    if (line.text.length > 140) return 0;
    const rank = headingSizes.indexOf(line.size);
    return rank === -1 ? 0 : Math.min(rank, 2) + 1;
  };

  // The usual distance between two lines of a paragraph: a low percentile
  // of all gaps, since gaps between paragraphs and sections are larger.
  const gaps: number[] = [];
  const margins = new Map<number, number>();
  let rightEdge = 0;
  lines.forEach((line, i) => {
    const gap = i > 0 && lines[i - 1].page === line.page ? lines[i - 1].y - line.y : 0;
    if (gap > 0) gaps.push(gap);
    if (line.size === bodySize) {
      tally(margins, Math.round(line.x), 1);
      rightEdge = Math.max(rightEdge, line.endX);
    }
  });
  gaps.sort((a, b) => a - b);
  const lineGap = gaps[Math.floor(gaps.length / 5)] ?? bodySize * 1.2;
  const leftMargin = mostCommon(margins) ?? 0;
  const textWidth = Math.max(rightEdge - leftMargin, 1);

  const blocks: Block[] = [];
  let open: Block | undefined;
  let previous: Line | undefined;

  const start = (kind: Block["kind"], prefix: string, text: string, x: number) => {
    open = { kind, prefix, text, x };
    blocks.push(open);
  };
  const append = (text: string) => {
    if (!open) return;
    // Rejoin a word that was hyphenated at the end of the line.
    if (/[a-z]-$/.test(open.text) && /^[a-z]/.test(text)) {
      open.text = open.text.slice(0, -1) + text;
    } else {
      open.text += ` ${text}`;
    }
  };

  for (const line of lines) {
    const level = headingLevel(line);
    const samePage = previous?.page === line.page;
    const gap = previous && samePage ? previous.y - line.y : 0;

    // Does this line continue the block above it?
    let continues = false;
    if (previous && samePage) {
      // The line above stopped well short of the right edge and this one
      // starts a sentence: the end of a paragraph or list item.
      const endedShort =
        rightEdge - previous.endX > textWidth * 0.2 && /^[A-Z0-9"“(]/.test(line.text);
      continues = gap > 0 && gap <= lineGap * 1.3 && !endedShort;
    } else if (previous) {
      // A sentence can run over a page break.
      continues = !/[.!?:]$/.test(previous.text) && /^[a-z]/.test(line.text);
    }

    if (level > 0) {
      if (open?.kind === "heading" && open.prefix.length === level + 1 && continues) {
        append(line.text); // A heading wrapped over two lines.
      } else {
        start("heading", "#".repeat(level) + " ", line.text, line.x);
      }
    } else if (BULLET.test(line.text)) {
      start("bullet", "- ", line.text.replace(BULLET, ""), line.x);
    } else if (NUMBERED.test(line.text)) {
      const [marker, number] = line.text.match(NUMBERED)!;
      start("number", `${number}. `, line.text.slice(marker.length), line.x);
    } else if (open && open.kind !== "heading" && continues) {
      append(line.text);
    } else {
      start("text", "", line.text, line.x);
    }
    previous = line;
  }

  // Many PDFs draw bullets as shapes, not text, which leaves list items as
  // indented blocks. Two or more in a row at the same indent are a list.
  const indented = (block?: Block) =>
    block?.kind === "text" && block.x - leftMargin > bodySize * 0.8;
  blocks.forEach((block, i) => {
    if (!indented(block)) return;
    const sameIndent = (other?: Block) =>
      (indented(other) || other?.kind === "bullet") &&
      Math.abs(other!.x - block.x) < 2;
    if (sameIndent(blocks[i - 1]) || sameIndent(blocks[i + 1])) {
      block.kind = "bullet";
      block.prefix = "- ";
    }
  });

  let markdown = "";
  blocks.forEach((block, i) => {
    let text = escapeMarkdown(block.text);
    // A paragraph that happens to start with "#" or ">" isn't a heading or quote.
    if (block.kind === "text") text = text.replace(/^([#>+])/, "\\$1");

    // Items of the same list stay together; other blocks get a blank line.
    const before = blocks[i - 1];
    const sameList =
      before?.kind === block.kind &&
      (block.kind === "bullet" || block.kind === "number");
    markdown += (i === 0 ? "" : sameList ? "\n" : "\n\n") + block.prefix + text;
  });
  return markdown;
}
