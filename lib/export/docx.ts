import "server-only";

import MarkdownIt from "markdown-it";
import type { Token } from "markdown-it";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ILevelsOptions,
  type IParagraphOptions,
  type IRunOptions,
  type ParagraphChild,
} from "docx";

// Builds a Word document from a note's Markdown. The Markdown is parsed
// with markdown-it (the parser the editor itself uses), and each block
// becomes a styled Word paragraph, list item or table.

const md = new MarkdownIt();

const FONT = "Arial";
const MONO = "Courier New";
const TEXT = "37352F";
const MUTED = "787774";
const CODE_FILL = "F1F1EF";
const RULE = "E3E2E0";
const LINK = "0B6BCB";

/** Twentieths of a point (Word's unit) per list or quote level. */
const INDENT = 360;

const HEADINGS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
  HeadingLevel.HEADING_6,
];

/**
 * Turns the inline part of a block (text, bold, links, code…) into runs.
 * `skip` drops that many characters from the start (a to-do's "[ ] ").
 */
function inlineRuns(
  tokens: Token[],
  base: IRunOptions = {},
  skip = 0
): ParagraphChild[] {
  const runs: ParagraphChild[] = [];
  const style = { bold: 0, italics: 0, strike: 0 };
  // While inside a link, runs are collected here instead.
  let link: { href: string; runs: TextRun[] } | undefined;

  const push = (options: IRunOptions) => {
    const run = new TextRun({
      ...base,
      ...(style.bold > 0 && { bold: true }),
      ...(style.italics > 0 && { italics: true }),
      ...(style.strike > 0 && { strike: true }),
      ...(link && { style: "Hyperlink" }),
      ...options,
    });
    (link ? link.runs : runs).push(run);
  };

  tokens.forEach((token, index) => {
    switch (token.type) {
      case "text": {
        const text = index === 0 ? token.content.slice(skip) : token.content;
        if (text) push({ text });
        break;
      }
      case "softbreak":
        push({ text: " " });
        break;
      case "hardbreak":
        push({ break: 1 });
        break;
      case "code_inline":
        push({
          text: token.content,
          font: MONO,
          color: "C4423B",
          shading: { type: ShadingType.CLEAR, fill: CODE_FILL, color: "auto" },
        });
        break;
      case "strong_open":
        style.bold++;
        break;
      case "strong_close":
        style.bold--;
        break;
      case "em_open":
        style.italics++;
        break;
      case "em_close":
        style.italics--;
        break;
      case "s_open":
        style.strike++;
        break;
      case "s_close":
        style.strike--;
        break;
      case "link_open":
        link = { href: String(token.attrGet("href") ?? ""), runs: [] };
        break;
      case "link_close":
        if (link) {
          const { href, runs: children } = link;
          link = undefined;
          if (children.length > 0) {
            runs.push(new ExternalHyperlink({ link: href, children }));
          }
        }
        break;
      case "image":
        // Images aren't exported; keep their description so nothing vanishes.
        if (token.content) push({ text: `[${token.content}]`, color: MUTED });
        break;
    }
  });
  return runs;
}

/** A to-do item starts with "[ ] " or "[x] " in the Markdown. */
const TASK = /^\[([ xX])\]\s+/;

function blocks(tokens: Token[]) {
  const out: (Paragraph | Table)[] = [];
  // Open lists, innermost last. Each ordered list gets its own numbering
  // instance, so every list starts again from 1.
  const lists: { ordered: boolean; instance: number }[] = [];
  let orderedLists = 0;
  let quoteDepth = 0;
  /** True until the first paragraph of the current list item is written. */
  let itemStart = false;

  /** Indentation and quote bar for a block at this position. */
  const placement = (): Partial<IParagraphOptions> => {
    const left = (lists.length + quoteDepth) * INDENT;
    return {
      ...(left > 0 && { indent: { left } }),
      ...(quoteDepth > 0 && {
        border: {
          left: { style: BorderStyle.SINGLE, size: 18, space: 10, color: TEXT },
        },
      }),
    };
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    switch (token.type) {
      case "bullet_list_open":
        lists.push({ ordered: false, instance: 0 });
        break;
      case "ordered_list_open":
        lists.push({ ordered: true, instance: orderedLists++ });
        break;
      case "bullet_list_close":
      case "ordered_list_close":
        lists.pop();
        break;
      case "list_item_open":
        itemStart = true;
        break;
      case "list_item_close":
        itemStart = false;
        break;
      case "blockquote_open":
        quoteDepth++;
        break;
      case "blockquote_close":
        quoteDepth--;
        break;

      case "heading_open": {
        const level = Number(token.tag.slice(1)) - 1;
        out.push(
          new Paragraph({
            heading: HEADINGS[level],
            children: inlineRuns(tokens[++i].children ?? []),
          })
        );
        break;
      }

      case "paragraph_open": {
        const inline = tokens[++i];
        const children = inline.children ?? [];
        const list = lists[lists.length - 1];

        if (list && itemStart) {
          itemStart = false;
          const level = Math.min(lists.length - 1, 5);
          const task = children[0]?.type === "text" && children[0].content.match(TASK);

          if (task) {
            // A to-do: a check box in place of the bullet.
            const done = task[1] !== " ";
            const left = (lists.length + quoteDepth) * INDENT;
            out.push(
              new Paragraph({
                indent: { left, hanging: INDENT },
                tabStops: [{ type: "left", position: left }],
                spacing: { after: 60 },
                children: [
                  new TextRun({
                    text: done ? "☑\t" : "☐\t",
                    font: "Segoe UI Symbol",
                  }),
                  ...inlineRuns(
                    children,
                    done ? { color: MUTED, strike: true } : {},
                    task[0].length
                  ),
                ],
              })
            );
          } else {
            out.push(
              new Paragraph({
                numbering: {
                  reference: list.ordered ? "numbers" : "bullets",
                  level,
                  instance: list.instance,
                },
                spacing: { after: 60 },
                children: inlineRuns(children),
              })
            );
          }
        } else {
          // A plain paragraph, or a further paragraph inside a list item.
          out.push(
            new Paragraph({
              ...(quoteDepth > 0 && { style: "Quote" }),
              ...placement(),
              children: inlineRuns(children),
            })
          );
        }
        break;
      }

      case "fence":
      case "code_block": {
        const lines = token.content.replace(/\n$/, "").split("\n");
        lines.forEach((line, index) =>
          out.push(
            new Paragraph({
              style: "Code",
              ...placement(),
              // One shaded block: only the last line has space after it.
              spacing: {
                before: index === 0 ? 80 : 0,
                after: index === lines.length - 1 ? 200 : 0,
                line: 276,
              },
              children: [new TextRun({ text: line || " " })],
            })
          )
        );
        break;
      }

      case "hr":
        out.push(
          new Paragraph({
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 6, space: 1, color: RULE },
            },
            spacing: { before: 120, after: 240 },
          })
        );
        break;

      case "table_open": {
        const rows: TableRow[] = [];
        let cells: TableCell[] = [];
        for (i++; tokens[i].type !== "table_close"; i++) {
          const current = tokens[i];
          if (current.type === "tr_open") cells = [];
          if (current.type === "tr_close") rows.push(new TableRow({ children: cells }));
          if (current.type === "th_open" || current.type === "td_open") {
            const header = current.type === "th_open";
            const align = String(current.attrGet("style") ?? "").match(
              /text-align:(\w+)/
            )?.[1];
            cells.push(
              new TableCell({
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                ...(header && {
                  shading: { type: ShadingType.CLEAR, fill: "F7F7F5", color: "auto" },
                }),
                children: [
                  new Paragraph({
                    spacing: { after: 0 },
                    alignment:
                      align === "center"
                        ? AlignmentType.CENTER
                        : align === "right"
                          ? AlignmentType.RIGHT
                          : AlignmentType.LEFT,
                    children: inlineRuns(
                      tokens[++i].children ?? [],
                      header ? { bold: true } : {}
                    ),
                  }),
                ],
              })
            );
          }
        }
        const border = { style: BorderStyle.SINGLE, size: 4, color: RULE };
        out.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: border,
              bottom: border,
              left: border,
              right: border,
              insideHorizontal: border,
              insideVertical: border,
            },
            rows,
          }),
          // Space after the table (Word tables have no margin of their own).
          new Paragraph({ spacing: { after: 80 } })
        );
        break;
      }
    }
  }
  return out;
}

const listLevels = (ordered: boolean): ILevelsOptions[] =>
  Array.from({ length: 6 }, (_, level) => ({
    level,
    format: ordered
      ? [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][level % 3]
      : LevelFormat.BULLET,
    text: ordered ? `%${level + 1}.` : ["•", "◦", "▪"][level % 3],
    alignment: AlignmentType.LEFT,
    style: {
      paragraph: { indent: { left: (level + 1) * INDENT, hanging: INDENT } },
    },
  }));

const heading = (size: number, before: number) => ({
  run: { size, bold: true, color: TEXT, font: FONT },
  paragraph: { spacing: { before, after: 80 }, keepNext: true },
});

/** The note as a .docx file. */
export async function noteToDocx(title: string, markdown: string) {
  const document = new Document({
    title,
    creator: "NotePal",
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 22, color: TEXT },
          paragraph: { spacing: { after: 140, line: 300 } },
        },
        title: {
          run: { size: 52, bold: true, color: TEXT, font: FONT },
          paragraph: { spacing: { after: 240 } },
        },
        heading1: heading(36, 400),
        heading2: heading(30, 340),
        heading3: heading(26, 280),
        heading4: heading(22, 240),
        heading5: heading(22, 240),
        heading6: heading(22, 240),
        hyperlink: { run: { color: LINK, underline: { color: LINK } } },
      },
      paragraphStyles: [
        // Repeats the document defaults: simpler viewers (macOS Quick Look,
        // TextEdit) only read fonts from named styles.
        {
          id: "Normal",
          name: "Normal",
          quickFormat: true,
          run: { font: FONT, size: 22, color: TEXT },
        },
        { id: "Quote", name: "Quote", basedOn: "Normal", run: { color: "55534E" } },
        {
          id: "Code",
          name: "Code",
          basedOn: "Normal",
          run: { font: MONO, size: 19 },
          paragraph: {
            shading: { type: ShadingType.CLEAR, fill: CODE_FILL, color: "auto" },
          },
        },
      ],
    },
    numbering: {
      config: [
        { reference: "bullets", levels: listLevels(false) },
        { reference: "numbers", levels: listLevels(true) },
      ],
    },
    sections: [
      {
        properties: {
          // 1 inch margins.
          page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
        },
        children: [
          new Paragraph({ heading: HeadingLevel.TITLE, text: title }),
          ...blocks(md.parse(markdown, {})),
        ],
      },
    ],
  });

  return Packer.toBuffer(document);
}
