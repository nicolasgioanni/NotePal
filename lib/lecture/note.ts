import "server-only";

import type { AiAccess } from "@/lib/ai/access";

/** Sentences per paragraph in the transcript at the bottom of the note. */
const SENTENCES_PER_PARAGRAPH = 5;

/**
 * Speech comes back as one long run of text. This breaks it into short
 * paragraphs so the transcript can be read and searched.
 */
export function transcriptParagraphs(transcript: string) {
  const sentences =
    transcript
      .replace(/\s+/g, " ")
      .trim()
      .match(/[^.!?…]+[.!?…]*\s*/g) ?? [];
  const paragraphs: string[] = [];
  for (let i = 0; i < sentences.length; i += SENTENCES_PER_PARAGRAPH) {
    paragraphs.push(
      sentences
        .slice(i, i + SENTENCES_PER_PARAGRAPH)
        .join("")
        .trim()
    );
  }
  return paragraphs.join("\n\n");
}

/** "Lecture, 4 Dec 2026": the title when the model doesn't supply one. */
export const fallbackTitle = () =>
  `Lecture, ${new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

/**
 * The note's Markdown: the written-up notes (if there are any), then the
 * transcript under its own heading, after a rule.
 */
export const lectureMarkdown = (notes: string, transcript: string) =>
  [notes.trim(), notes.trim() && "---", "## Transcript", transcriptParagraphs(transcript)]
    .filter(Boolean)
    .join("\n\n");

const lectureSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "markdown"],
  properties: { title: { type: "string" }, markdown: { type: "string" } },
};

/**
 * One model call that turns a lecture transcript into study notes. Returns
 * null if the reply can't be used, so the caller can keep the transcript.
 */
export async function writeLectureNotes(
  ai: AiAccess,
  transcript: string,
  language: string
) {
  const result = (await ai.json(
    [
      {
        role: "system",
        content:
          "You turn the transcript of a lecture into clear study notes in Markdown. " +
          "The transcript comes from speech recognition, so fix obvious mishearings from context and ignore filler, repetition and classroom logistics. " +
          "Use only what the lecturer said: do not add facts. " +
          "Structure the notes as: a one-paragraph summary; then the lecture's topics in order, each under a '## ' heading with short bullet points (use '### ' for sub-topics, and tables or numbered steps where they fit); " +
          "then '## Key points' with the 3 to 7 most important takeaways as bullets; " +
          "then '## Terms' with a bulleted list of the terms that were defined, each as '**term**: definition'. Leave out a section that would be empty. " +
          "Do not include a top-level '# ' heading or the transcript itself. " +
          'Reply with JSON: {"title": a specific title for the lecture of at most 8 words, "markdown": the notes}.' +
          language,
      },
      { role: "user", content: transcript },
    ],
    { name: "lecture_notes", schema: lectureSchema }
  )) as { title?: unknown; markdown?: unknown } | null;

  if (typeof result?.markdown !== "string" || !result.markdown.trim()) return null;
  return {
    title: typeof result.title === "string" ? result.title.trim().slice(0, 200) : "",
    markdown: result.markdown,
  };
}
