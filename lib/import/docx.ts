import "server-only";

import mammoth from "mammoth";
import TurndownService from "turndown";
import { ImportError } from "./errors";

// Word → HTML with mammoth (which maps Word's styles to headings, lists,
// links and tables), then HTML → Markdown with turndown.

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
  emDelimiter: "*",
  hr: "---",
});

turndown.remove("img");

// Code that arrives as a bare <pre> (see the style map below).
turndown.addRule("codeBlock", {
  filter: (node) => node.nodeName === "PRE" && !node.querySelector("code"),
  replacement: (_content, node) => `\n\n\`\`\`\n${node.textContent}\n\`\`\`\n\n`,
});

turndown.addRule("strikethrough", {
  filter: ["s", "del"],
  replacement: (content) => `~~${content}~~`,
});

// Bookmarks, footnote references and table-of-contents entries link to
// places inside the Word file, which don't exist in a note.
turndown.addRule("internalLinks", {
  filter: (node) =>
    node.nodeName === "A" && !/^(https?:|mailto:)/i.test(node.getAttribute("href") ?? ""),
  replacement: (content) => content,
});

// Tables become pipe tables. Markdown tables need a header row and one line
// per cell, so the first row is used as the header and each cell is
// flattened to a single line.
turndown.addRule("table", {
  filter: "table",
  replacement: (_content, node) => {
    const rows = Array.from((node as HTMLTableElement).rows).map((row) =>
      Array.from(row.cells).map((cell) =>
        turndown
          .turndown(cell.innerHTML)
          .replace(/\s*\n\s*/g, " ")
          .replace(/\|/g, "\\|")
          .trim()
      )
    );
    const columns = Math.max(0, ...rows.map((row) => row.length));
    if (columns === 0) return "";

    const line = (cells: string[]) =>
      `| ${Array.from({ length: columns }, (_, i) => cells[i] || " ").join(" | ")} |`;
    // The header row is bold already, so "**Name**" is just noise there.
    const [header, ...body] = rows;
    header.forEach((cell, i) => {
      header[i] = cell.replace(/^\*\*(.*)\*\*$/, "$1");
    });
    return `\n\n${[line(header), line(Array(columns).fill("---")), ...body.map(line)].join("\n")}\n\n`;
  },
});

export async function docxToMarkdown(buffer: Buffer) {
  let images = 0;

  const { value: html } = await mammoth
    .convertToHtml(
      { buffer },
      {
        // On top of mammoth's defaults (headings, lists, bold, links…).
        styleMap: [
          "strike => s",
          "p[style-name='Title'] => h1:fresh",
          "p[style-name='Quote'] => blockquote > p:fresh",
          "p[style-name='Code'] => pre:separator('\n')",
        ],
        // Images aren't imported; count them so the dialog can say so.
        convertImage: mammoth.images.imgElement(async () => {
          images++;
          return { src: "" };
        }),
      }
    )
    .catch(() => {
      throw new ImportError(
        "Couldn't read this Word document. It may be damaged or password-protected."
      );
    });

  const markdown = turndown
    .turndown(html)
    // Check boxes typed as symbols (as in NotePal's own Word export) are to-dos.
    .replace(/^☐\s+/gm, "- [ ] ")
    .replace(/^[☑☒]\s+(?:~~(.*)~~|(.*))$/gm, "- [x] $1$2");

  return { markdown, images };
}
