"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

// "Copy page": the page as Markdown, for pasting into a note, an issue or
// an AI assistant. It is read from the page as shown, so it always matches
// what is on screen (the chosen code tab included).

const SKIP = "[data-copy-skip], [hidden], button, svg, script, style";

/** One element (and what is inside it) as Markdown. Code goes into `blocks`. */
const toMarkdown = (node: Node, blocks: string[]): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/\s+/g, " ");
  }
  if (!(node instanceof HTMLElement) || node.matches(SKIP)) return "";

  const inner = () =>
    [...node.childNodes].map((child) => toMarkdown(child, blocks)).join("");
  const text = () => (node.textContent ?? "").replace(/\s+/g, " ").trim();
  const tag = node.tagName.toLowerCase();

  switch (tag) {
    case "h1":
    case "h2":
    case "h3":
    case "h4":
      return `\n\n${"#".repeat(Number(tag[1]))} ${text()}\n\n`;
    case "p":
    case "summary":
      return `\n\n${inner().trim()}\n\n`;
    case "br":
      return "\n";
    case "strong":
    case "b":
      return `**${inner().trim()}**`;
    case "code":
      return `\`${text()}\``;
    case "a": {
      const href = (node as HTMLAnchorElement).href;
      return href ? `[${inner().trim()}](${href})` : inner();
    }
    case "pre": {
      const lang = node.closest<HTMLElement>("[data-lang]")?.dataset.lang ?? "";
      blocks.push(
        `\`\`\`${lang === "text" ? "" : lang}\n${(node.textContent ?? "").trimEnd()}\n\`\`\``
      );
      return `\n\n\u0000${blocks.length - 1}\u0000\n\n`;
    }
    case "ul":
    case "ol": {
      const start = (node as HTMLOListElement).start || 1;
      const items = [...node.children].map((item, at) => {
        const mark = tag === "ol" ? `${start + at}. ` : "- ";
        const body = tidy(toMarkdown(item, blocks));
        return mark + body.replace(/\n/g, `\n${" ".repeat(mark.length)}`);
      });
      return `\n\n${items.join("\n")}\n\n`;
    }
    case "table": {
      const rows = [...node.querySelectorAll("tr")].map(
        (row) =>
          `| ${[...row.children]
            .map((cell) => tidy(toMarkdown(cell, blocks)).replace(/\n+/g, " "))
            .join(" | ")} |`
      );
      const columns = node.querySelector("tr")?.children.length ?? 0;
      rows.splice(1, 0, `|${" --- |".repeat(columns)}`);
      return `\n\n${rows.join("\n")}\n\n`;
    }
    default:
      // A callout reads as a quote.
      return node.matches(".docs-callout")
        ? `\n\n${tidy(inner()).replace(/^/gm, "> ")}\n\n`
        : inner();
  }
};

/** Markdown with its stray spaces and blank lines removed. */
const tidy = (markdown: string) =>
  markdown
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+\n/g, "\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const pageMarkdown = () => {
  const page = document.querySelector("[data-docs-page]");
  if (!page) return "";
  const blocks: string[] = [];
  // Put each code block back where it was, indented like its line.
  return tidy(toMarkdown(page, blocks)).replace(
    /^([ \t>]*)\u0000(\d+)\u0000/gm,
    (_, indent: string, at: string) =>
      blocks[Number(at)].replace(/^/gm, indent)
  );
};

/** Beside a page's title: copies the page as Markdown. */
export function CopyPage() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageMarkdown());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={copy}
      title="Copy this page as Markdown"
      className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span aria-live="polite">{copied ? "Copied" : "Copy page"}</span>
    </button>
  );
}
