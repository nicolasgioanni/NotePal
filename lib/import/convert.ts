import "server-only";

import type { AiAccess } from "@/lib/ai/access";
import { ImportError } from "./errors";
import { importKind } from "./limits";

/** What a file turns into: a note, plus things worth telling the user. */
export interface ImportedNote {
  title: string;
  markdown: string;
  notes: string[];
}

// A Firestore document holds at most 1 MiB, title and other fields included.
const MAX_MARKDOWN_BYTES = 900_000;
// Longer texts would take the model longer than the route is allowed to run.
const MAX_CLEANUP_CHARS = 24_000;

const startsWith = (bytes: Uint8Array, signature: string) =>
  [...signature].every((char, i) => bytes[i] === char.charCodeAt(0));

function decodeText(bytes: Uint8Array) {
  if (bytes.includes(0)) {
    throw new ImportError("This doesn't look like a text file.");
  }
  // TextDecoder drops the byte order mark some editors add.
  return new TextDecoder("utf-8").decode(bytes).replace(/\r\n?/g, "\n");
}

/**
 * Takes the note's title from the text when it opens with one: a `title:` in
 * YAML front matter, or a top-level heading on the first line (which is then
 * removed, as the note shows its title above the text). Otherwise the file
 * name is used.
 */
function splitTitle(markdown: string, fileName: string) {
  let body = markdown.trim();
  let title = "";

  const frontMatter = body.match(/^---\n([\s\S]*?)\n---(\n|$)/);
  if (frontMatter) {
    body = body.slice(frontMatter[0].length).trim();
    title =
      frontMatter[1].match(/^title:\s*["']?(.+?)["']?\s*$/m)?.[1].trim() ?? "";
  }

  const heading = body.match(/^#[ \t]+(.+?)[ \t]*#*[ \t]*(\n|$)/);
  if (heading) {
    // Plain text only: drop emphasis marks, link targets and escapes.
    const text = heading[1]
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/(\*\*|__|[*_`~])/g, "")
      .replace(/\\(.)/g, "$1")
      .trim();
    title ||= text;
    // Don't show the same title twice; a different heading stays.
    if (text === title) body = body.slice(heading[0].length).trim();
  }

  title ||= fileName.replace(/\.[^.]+$/, "").trim() || "Untitled";
  return { title: title.slice(0, 200), markdown: body };
}

/** Asks the model to turn text extracted from a PDF into tidy Markdown. */
async function cleanUp(ai: AiAccess, markdown: string) {
  const reply = await ai.text([
      {
        role: "system",
        content:
          "You turn raw text extracted from a PDF into clean, well-structured Markdown notes. " +
          "Keep all of the content and its wording: do not summarise, shorten, comment or add facts. " +
          "Repair what the extraction broke: join lines and hyphenated words that were split, " +
          "restore headings (#, ##, ###), bulleted and numbered lists, tables and code blocks, " +
          "and remove page numbers and repeated page headers or footers. " +
          "Start with one '# ' heading holding the document's title. " +
          "Reply with the Markdown only, not wrapped in a code fence.",
      },
      { role: "user", content: markdown },
  ]);

  const cleaned = reply.trim();
  if (!cleaned) throw new Error("Empty clean-up response");
  // In case the reply is wrapped in a fence anyway.
  return cleaned.replace(/^```(?:markdown|md)?\n([\s\S]*?)\n```$/, "$1");
}

/**
 * Converts an uploaded file to a note. `cleanupWithAi` is only called for
 * PDFs, and resolves to the model to use, or to a reason when AI clean-up
 * isn't available.
 */
export async function convertFile(
  fileName: string,
  bytes: Uint8Array,
  cleanupWithAi?: () => Promise<AiAccess | string>
): Promise<ImportedNote> {
  const kind = importKind(fileName);
  const notes: string[] = [];
  let markdown: string;

  if (kind === "markdown") {
    markdown = decodeText(bytes);
  } else if (kind === "docx") {
    if (!startsWith(bytes, "PK")) {
      throw new ImportError("This isn't a valid .docx file.");
    }
    // Loaded on demand, so each format only pays for its own parser.
    const { docxToMarkdown } = await import("./docx");
    const result = await docxToMarkdown(Buffer.from(bytes));
    markdown = result.markdown;
    if (result.images > 0) {
      notes.push(
        `${result.images} image${result.images === 1 ? " was" : "s were"} skipped.`
      );
    }
  } else if (kind === "pdf") {
    if (!startsWith(bytes, "%PDF")) {
      throw new ImportError("This isn't a valid PDF file.");
    }
    const { pdfToMarkdown } = await import("./pdf");
    markdown = await pdfToMarkdown(bytes);

    if (cleanupWithAi) {
      if (markdown.length > MAX_CLEANUP_CHARS) {
        notes.push("Too long for AI clean-up, so the extracted text was kept.");
      } else {
        const ai = await cleanupWithAi();
        if (typeof ai === "string") {
          notes.push(ai);
        } else {
          try {
            markdown = await cleanUp(ai, markdown);
            notes.push("Cleaned up with AI.");
          } catch (error) {
            console.error("Import clean-up failed:", error);
            await ai.refund();
            notes.push("AI clean-up failed, so the extracted text was kept.");
          }
        }
      }
    }
  } else {
    throw new ImportError("Unsupported file type.", 415);
  }

  if (!markdown.trim()) {
    throw new ImportError("There's no text in this file.");
  }
  if (Buffer.byteLength(markdown) > MAX_MARKDOWN_BYTES) {
    throw new ImportError(
      "There's too much text in this file for one note. Split it into smaller files."
    );
  }

  return { ...splitTitle(markdown, fileName), notes };
}
