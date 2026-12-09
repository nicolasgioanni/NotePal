import { z } from "zod";
import { MAX_MESSAGE_CHARS } from "@/lib/ai-chat/protocol";
import { isEmojiIcon } from "@/lib/icon";

// The shapes of the REST API (/api/v1): what each endpoint takes and returns.
// The routes validate requests with these, and the OpenAPI document served
// at /api/v1/openapi.json is generated from them (lib/api/openapi.ts), so
// the reference can't drift from the code.

const MAX_TITLE = 200;
const MAX_MARKDOWN = 100_000;

const id = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/, "Not a valid id.");
const title = z.string().trim().min(1).max(MAX_TITLE);
const timestamp = z.iso.datetime().describe("ISO 8601, UTC.");

/** For PATCH bodies: every field is optional, but one has to be there. */
const someField = [
  (data: object) => Object.keys(data).length > 0,
  "Send at least one field.",
] as const;

const moveTo = id
  .nullable()
  .optional()
  .describe("Moves it to this folder of yours. Null moves it to the top level.");

const favorite = z
  .boolean()
  .optional()
  .describe("Whether it is in Favorites in the sidebar.");

const icon = z
  .string()
  .nullable()
  .describe("The emoji shown as its icon. Null if it has none.");

const setIcon = z
  .string()
  .refine(isEmojiIcon, "Must be a single emoji.")
  .nullable()
  .optional()
  .describe("A single emoji to show as its icon. Null removes the icon.");

// --- Lists ---

export const listQuery = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(20)
    .describe("How many items to return (1 to 100)."),
  cursor: id
    .optional()
    .describe("`next_cursor` from the previous page, to get the next one."),
});

const page = <T extends z.ZodType>(item: T) =>
  z.object({
    data: z.array(item),
    has_more: z.boolean(),
    next_cursor: z
      .string()
      .nullable()
      .describe("Pass as `cursor` for the next page. Null on the last page."),
  });

// --- Notes ---

export const noteSummary = z.object({
  id: z.string(),
  title: z.string(),
  folder_id: z.string().nullable(),
  favorite: z.boolean(),
  icon,
  characters: z.number().int().describe("Length of the note's Markdown."),
  created_at: timestamp,
  updated_at: timestamp.nullable().describe("Null if never edited."),
});

export const note = noteSummary.extend({
  markdown: z.string().describe("The note's content as Markdown."),
});

export const noteCreate = z.object({
  title: title.optional().describe('Defaults to "Untitled".'),
  markdown: z.string().max(MAX_MARKDOWN).optional(),
  folder_id: id
    .nullable()
    .optional()
    .describe("A folder of yours. Unknown ids are ignored."),
});

export const noteUpdate = z
  .object({
    title: title.optional(),
    markdown: z
      .string()
      .max(MAX_MARKDOWN)
      .optional()
      .describe("Replaces the whole content."),
    folder_id: moveTo,
    favorite: favorite,
    icon: setIcon,
  })
  .refine(...someField);

export const deleted = z.object({
  id: z.string(),
  deleted: z.literal(true),
});

// --- Folders ---

export const folder = z.object({
  id: z.string(),
  title: z.string(),
  parent_folder_id: z.string().nullable(),
  icon,
  created_at: timestamp,
});

export const folderCreate = z.object({
  title: title.optional().describe('Defaults to "Untitled".'),
  parent_folder_id: id
    .nullable()
    .optional()
    .describe("A folder of yours to put it in. Unknown ids are ignored."),
});

export const folderUpdate = z
  .object({
    title: title.optional(),
    parent_folder_id: id
      .nullable()
      .optional()
      .describe(
        "Moves it into this folder of yours. Null moves it to the top level. A folder can't go into itself or into a folder inside it."
      ),
    icon: setIcon,
  })
  .refine(...someField);

// --- Flashcard decks ---

const card = z.object({
  front: z.string().trim().min(1).max(500),
  back: z.string().trim().min(1).max(500),
});

export const deckSummary = z.object({
  id: z.string(),
  title: z.string(),
  folder_id: z.string().nullable(),
  favorite: z.boolean(),
  icon,
  card_count: z.number().int(),
  created_at: timestamp,
});

export const deck = deckSummary.extend({
  cards: z.array(card.extend({ id: z.string() })),
});

export const deckCreate = z.object({
  title,
  cards: z.array(card).min(1).max(100),
  folder_id: id.nullable().optional(),
});

export const deckUpdate = z
  .object({
    title: title.optional(),
    cards: z
      .array(card)
      .min(1)
      .max(100)
      .optional()
      .describe("Replaces all of the deck's cards."),
    folder_id: moveTo,
    favorite,
    icon: setIcon,
  })
  .refine(...someField);

// --- Quizzes ---

const questionType = z.enum([
  "multiple_choice",
  "true_false",
  "multiple_select",
  "fill_blank",
  "short_answer",
]);

export const question = z.object({
  id: z.string(),
  type: questionType,
  question: z.string(),
  answer: z
    .string()
    .describe(
      'The correct answer. "True" or "False" for true_false; the model answer for short_answer.'
    ),
  false_answers: z.array(z.string()).describe("The wrong options."),
  answers: z
    .array(z.string())
    .optional()
    .describe("multiple_select: every correct option."),
  accepted_answers: z
    .array(z.string())
    .optional()
    .describe("fill_blank: other answers that also count."),
  explanation: z.string().optional(),
});

export const questionCreate = z.object({
  type: questionType.default("multiple_choice"),
  question: z
    .string()
    .describe('For fill_blank, mark the gap with "_____" (five underscores).'),
  answer: z.string().optional(),
  false_answers: z.array(z.string()).optional(),
  answers: z.array(z.string()).optional(),
  accepted_answers: z.array(z.string()).optional(),
  explanation: z.string().optional(),
});

export const quizSummary = z.object({
  id: z.string(),
  title: z.string(),
  folder_id: z.string().nullable(),
  favorite: z.boolean(),
  icon,
  question_count: z.number().int(),
  created_at: timestamp,
});

export const quiz = quizSummary.extend({ questions: z.array(question) });

export const quizCreate = z.object({
  title,
  questions: z.array(questionCreate).min(1).max(50),
  folder_id: id.nullable().optional(),
});

export const quizUpdate = z
  .object({
    title: title.optional(),
    questions: z
      .array(questionCreate)
      .min(1)
      .max(50)
      .optional()
      .describe("Replaces all of the quiz's questions."),
    folder_id: moveTo,
    favorite,
    icon: setIcon,
  })
  .refine(...someField);

// --- Search ---

export const searchQuery = z.object({
  q: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("Keywords. Words are matched literally in titles and text."),
});

export const searchResults = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      folder: z.string().nullable().describe("The folder's title."),
      excerpt: z.string().describe("Text around the first match."),
    })
  ),
});

// --- Ask ---

export const askBody = z.object({
  question: z
    .string()
    .trim()
    .min(1)
    .max(MAX_MESSAGE_CHARS)
    .describe("What to ask NotePal AI."),
  note_id: id
    .optional()
    .describe("A note to give the AI with the question, read in full."),
});

const source = z.object({
  type: z.enum(["document", "flashcards", "quiz"]),
  id: z.string(),
  title: z.string(),
});

export const askResult = z.object({
  answer: z.string().describe("The answer, in Markdown."),
  sources: z
    .array(source)
    .describe("The notes, decks and quizzes the AI read or created."),
  model: z.string(),
  usage_percent: z
    .number()
    .describe(
      "The share of the account's daily AI usage limit this request used, as a percentage (for example 0.9), from the tokens the model used. 0 when the model runs on the account's own API key."
    ),
});

// --- AI usage ---

export const usage = z.object({
  percent_left: z
    .number()
    .int()
    .describe(
      "How much of today's AI usage limit is left, from 100 down to 0. At 0, AI requests answer 402 until the reset."
    ),
  percent_used: z.number().int().describe("100 minus percent_left."),
  resets_at: timestamp.describe("When it goes back to 100: 00:00 UTC."),
});

// --- Errors ---

export const error = z.object({
  error: z.object({
    code: z.enum([
      "unauthorized",
      "invalid_request",
      "not_found",
      "usage_limit_reached",
      "rate_limited",
      "internal_error",
    ]),
    message: z.string(),
  }),
});

export const pages = {
  notes: page(noteSummary),
  folders: page(folder),
  decks: page(deckSummary),
  quizzes: page(quizSummary),
};
