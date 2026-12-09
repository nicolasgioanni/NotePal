import type { AiMessage } from "@/lib/ai/calls";

/** How much of the note on each side of the text the model reads. */
const MAX_CONTEXT = 1500;

/** What each menu command asks for. */
const TASKS: Record<string, string> = {
  improve:
    "Improve the writing of {part}: make it clearer and smoother. Keep its meaning and roughly its length.",
  fix: "Fix the spelling, grammar and punctuation mistakes in {part}. Change nothing else. If there are no mistakes, return the text unchanged.",
  shorter: "Make {part} shorter. Keep its meaning.",
  longer: "Make {part} longer by adding relevant detail. Keep its meaning.",
  zap: "Follow this instruction for {part}: {command}",
};

// The editor sends whole sentences even when only a few words of one are
// selected, and puts the reply in their place. Whole sentences in, whole
// sentences out: the reply can't leave a broken sentence behind.
const RULES =
  "You edit text in the user's note. The text to rewrite is in <text> tags. " +
  "What comes before and after it in the note is given in <before> and <after> tags, for context only.\n\n" +
  "Reply with the complete new version of <text> and nothing else: no introduction, no explanation, no tags, no quotation marks around it. " +
  "Your reply replaces <text> in the note, between <before> and <after>, which stay as they are.\n" +
  "- Do not repeat or continue anything from <before> or <after>.\n" +
  "- When the user selected only some words of <text>, the task is about those words. " +
  "Keep the rest of <text> word for word, changing other words only where the sentence needs it to stay correct.\n" +
  "- Reply with complete, correct sentences that start and end where <text> does. If <text> is a title or a list item and not a sentence, keep it one.\n" +
  "- Keep the language of <text>, and its Markdown formatting such as bold and links.\n";
const INLINE_RULE =
  "- <text> is part of one line. Reply with a single run of text: no line breaks, headings, lists or tables.\n";
const BLOCK_RULE =
  "- Use Markdown structure such as lists or headings only where <text> has it or the task asks for it.\n";
const QUESTION_RULE =
  "\nIf the instruction is a question about the text and not a request to change it, answer the question briefly instead.";

type EditRequest = {
  option: unknown;
  /** The text to rewrite, as Markdown. */
  prompt: string;
  /** The words of it the user selected, if not all of it. */
  focus?: unknown;
  /** A typed instruction, for the "zap" option. */
  command?: unknown;
  /** The note's text before and after the text to rewrite. */
  before?: unknown;
  after?: unknown;
  /** The text is part of one block. */
  inline?: unknown;
  /** The replacement written so far, when this request changes it. */
  draft?: unknown;
};

/**
 * The prompt for rewriting part of a note in place, or null if the request
 * isn't one (no surrounding text, or not an editing option).
 */
export function editMessages({
  option,
  prompt,
  focus,
  command,
  before,
  after,
  inline,
  draft,
}: EditRequest): AiMessage[] | null {
  if (typeof before !== "string" || typeof after !== "string") return null;
  if (typeof option !== "string" || !Object.hasOwn(TASKS, option)) return null;
  if (option === "zap" && typeof command !== "string") return null;

  const selected = typeof focus === "string" && focus.trim() ? focus : null;
  const hasDraft = typeof draft === "string" && draft.trim() !== "";
  const task = TASKS[option]
    .replace(
      "{part}",
      hasDraft ? "the draft" : selected ? "the selected words" : "the text"
    )
    .replace("{command}", String(command));

  return [
    {
      role: "system",
      content:
        RULES +
        (inline === true ? INLINE_RULE : BLOCK_RULE) +
        (option === "zap" ? QUESTION_RULE : ""),
    },
    {
      role: "user",
      content:
        `<before>${before.slice(-MAX_CONTEXT)}</before>\n` +
        `<text>${prompt}</text>\n` +
        `<after>${after.slice(0, MAX_CONTEXT)}</after>\n` +
        (selected
          ? `In <text>, the user selected these words: "${selected}"\n`
          : "") +
        (hasDraft
          ? `<draft>${draft}</draft>\n` +
            "<draft> is a new version of <text> that was already written. Reply with the next version of it.\n"
          : "") +
        `Task: ${task}`,
    },
  ];
}
