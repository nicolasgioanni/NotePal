import { z } from "zod";
import * as s from "@/lib/api/schemas";

// The OpenAPI 3.1 document for /api/v1, built from the zod schemas the
// routes validate with. Served at /api/v1/openapi.json and rendered as the
// API reference in the docs (/docs/api).

export type Operation = {
  method: "get" | "post" | "patch" | "delete";
  path: string;
  tag: string;
  summary: string;
  description?: string;
  /** True when the path has an {id}. */
  id?: boolean;
  query?: z.ZodObject;
  body?: z.ZodType;
  /** An example request body, for the docs. */
  example?: unknown;
  response: z.ZodType;
  /** An example of what comes back, for the docs. */
  responseExample: unknown;
  status?: 200 | 201;
  /** Error statuses beyond 401 and 429, which every operation can return. */
  errors?: (400 | 402 | 404)[];
};

// Example objects for the responses below.
const NOTE_SUMMARY = {
  id: "IAIEL5EeXZOblXUZFhfL",
  title: "Photosynthesis",
  folder_id: "PAZImL7nKT3Js4Z44yoG",
  favorite: false,
  icon: "🌱",
  characters: 1482,
  created_at: "2026-12-05T19:28:03.041Z",
  updated_at: "2026-12-06T08:12:44.310Z",
};
const NOTE = {
  ...NOTE_SUMMARY,
  markdown: "## Stage 1\n\nChlorophyll absorbs light in the thylakoid membranes.",
};
const DECK_SUMMARY = {
  id: "dsMU4m30fOwrWZAMHNXB",
  title: "Cell organelles",
  folder_id: null,
  favorite: false,
  icon: null,
  card_count: 1,
  created_at: "2026-12-05T19:28:03.036Z",
};
const DECK = {
  ...DECK_SUMMARY,
  cards: [
    {
      id: "3c345ea7-6270-4256-b583-9867ab552aef",
      front: "Where is ATP made?",
      back: "In the mitochondria",
    },
  ],
};
const QUIZ_SUMMARY = {
  id: "hR5oDxw8rPOEdQ0AEmn9",
  title: "Photosynthesis check",
  folder_id: null,
  favorite: false,
  icon: null,
  question_count: 1,
  created_at: "2026-12-05T19:28:03.036Z",
};
const QUIZ = {
  ...QUIZ_SUMMARY,
  questions: [
    {
      id: "d64370ec-5c5c-42e6-862d-e34ceee8d83e",
      type: "multiple_choice",
      question: "Where do the light-dependent reactions happen?",
      answer: "Thylakoid membranes",
      false_answers: ["Stroma", "Cytoplasm"],
    },
  ],
};
const FOLDER = {
  id: "PAZImL7nKT3Js4Z44yoG",
  title: "Biology 101",
  parent_folder_id: null,
  icon: "🧬",
  created_at: "2026-12-05T19:28:03.036Z",
};
const TRASH =
  "It stays in the trash for 30 days and can be restored in the app.";
const pageOf = (item: unknown) => ({
  data: [item],
  has_more: false,
  next_cursor: null,
});

export const operations: Operation[] = [
  {
    method: "get",
    path: "/notes",
    responseExample: pageOf(NOTE_SUMMARY),
    tag: "Notes",
    summary: "List notes",
    description: "Notes that aren't in the trash, newest first, without their content.",
    query: s.listQuery,
    response: s.pages.notes,
    errors: [400],
  },
  {
    method: "post",
    path: "/notes",
    responseExample: { ...NOTE, title: "Krebs cycle", characters: 44, updated_at: null, markdown: "## Steps\n\n1. Acetyl-CoA joins oxaloacetate." },
    tag: "Notes",
    summary: "Create a note",
    body: s.noteCreate,
    example: { title: "Krebs cycle", markdown: "## Steps\n\n1. Acetyl-CoA joins oxaloacetate." },
    response: s.note,
    status: 201,
    errors: [400],
  },
  {
    method: "get",
    path: "/notes/{id}",
    responseExample: NOTE,
    tag: "Notes",
    summary: "Get a note",
    description: "One note with its content as Markdown.",
    id: true,
    response: s.note,
    errors: [404],
  },
  {
    method: "patch",
    path: "/notes/{id}",
    responseExample: { ...NOTE, title: "Krebs cycle (revised)" },
    tag: "Notes",
    summary: "Update a note",
    description:
      "Changes the fields you send and leaves the others as they are. Send `folder_id` to move the note, `favorite` to add it to Favorites or take it out, and `icon` to set its emoji icon or remove it.",
    id: true,
    body: s.noteUpdate,
    example: { title: "Krebs cycle (revised)" },
    response: s.note,
    errors: [400, 404],
  },
  {
    method: "delete",
    path: "/notes/{id}",
    responseExample: { id: NOTE.id, deleted: true },
    tag: "Notes",
    summary: "Move a note to the trash",
    description: TRASH,
    id: true,
    response: s.deleted,
    errors: [404],
  },
  {
    method: "get",
    path: "/folders",
    responseExample: pageOf(FOLDER),
    tag: "Folders",
    summary: "List folders",
    query: s.listQuery,
    response: s.pages.folders,
    errors: [400],
  },
  {
    method: "post",
    path: "/folders",
    responseExample: { ...FOLDER, id: "u2Wq8nRkT0cYb1LxEo5d", title: "Week 3", parent_folder_id: FOLDER.id },
    tag: "Folders",
    summary: "Create a folder",
    body: s.folderCreate,
    example: { title: "Week 3", parent_folder_id: FOLDER.id },
    response: s.folder,
    status: 201,
    errors: [400],
  },
  {
    method: "get",
    path: "/folders/{id}",
    responseExample: FOLDER,
    tag: "Folders",
    summary: "Get a folder",
    description:
      "The folder itself. To see what is in it, list notes, decks or quizzes and keep those whose `folder_id` is this folder's id.",
    id: true,
    response: s.folder,
    errors: [404],
  },
  {
    method: "patch",
    path: "/folders/{id}",
    responseExample: { ...FOLDER, title: "Biology 102" },
    tag: "Folders",
    summary: "Update a folder",
    description:
      "Renames the folder, moves it into another folder, or sets or removes its emoji icon.",
    id: true,
    body: s.folderUpdate,
    example: { title: "Biology 102" },
    response: s.folder,
    errors: [400, 404],
  },
  {
    method: "delete",
    path: "/folders/{id}",
    responseExample: { id: FOLDER.id, deleted: true },
    tag: "Folders",
    summary: "Move a folder to the trash",
    description: `Everything inside the folder goes to the trash with it, as one entry. ${TRASH}`,
    id: true,
    response: s.deleted,
    errors: [404],
  },
  {
    method: "get",
    path: "/decks",
    responseExample: pageOf(DECK_SUMMARY),
    tag: "Flashcard decks",
    summary: "List flashcard decks",
    query: s.listQuery,
    response: s.pages.decks,
    errors: [400],
  },
  {
    method: "post",
    path: "/decks",
    responseExample: DECK,
    tag: "Flashcard decks",
    summary: "Create a flashcard deck",
    body: s.deckCreate,
    example: {
      title: "Cell organelles",
      cards: [{ front: "Where is ATP made?", back: "In the mitochondria" }],
    },
    response: s.deck,
    status: 201,
    errors: [400],
  },
  {
    method: "get",
    path: "/decks/{id}",
    responseExample: DECK,
    tag: "Flashcard decks",
    summary: "Get a flashcard deck",
    id: true,
    response: s.deck,
    errors: [404],
  },
  {
    method: "patch",
    path: "/decks/{id}",
    responseExample: { ...DECK, folder_id: FOLDER.id },
    tag: "Flashcard decks",
    summary: "Update a flashcard deck",
    description:
      "Changes the fields you send and leaves the others as they are. `cards` replaces every card in the deck, so to add one, send the cards it has plus the new one. `icon` sets the deck's emoji icon, or removes it with null.",
    id: true,
    body: s.deckUpdate,
    example: { folder_id: FOLDER.id },
    response: s.deck,
    errors: [400, 404],
  },
  {
    method: "delete",
    path: "/decks/{id}",
    responseExample: { id: DECK.id, deleted: true },
    tag: "Flashcard decks",
    summary: "Move a flashcard deck to the trash",
    description: TRASH,
    id: true,
    response: s.deleted,
    errors: [404],
  },
  {
    method: "get",
    path: "/quizzes",
    responseExample: pageOf(QUIZ_SUMMARY),
    tag: "Quizzes",
    summary: "List quizzes",
    query: s.listQuery,
    response: s.pages.quizzes,
    errors: [400],
  },
  {
    method: "post",
    path: "/quizzes",
    responseExample: QUIZ,
    tag: "Quizzes",
    summary: "Create a quiz",
    description:
      "Each question is checked by the rules of its type: multiple_choice needs `answer` and at least one of `false_answers`; true_false needs `answer` \"True\" or \"False\"; multiple_select needs `answers` and `false_answers`; fill_blank needs a \"_____\" in the question and an `answer`; short_answer needs a model `answer`.",
    body: s.quizCreate,
    example: {
      title: "Photosynthesis check",
      questions: [
        {
          type: "multiple_choice",
          question: "Where do the light-dependent reactions happen?",
          answer: "Thylakoid membranes",
          false_answers: ["Stroma", "Cytoplasm"],
        },
      ],
    },
    response: s.quiz,
    status: 201,
    errors: [400],
  },
  {
    method: "get",
    path: "/quizzes/{id}",
    responseExample: QUIZ,
    tag: "Quizzes",
    summary: "Get a quiz",
    id: true,
    response: s.quiz,
    errors: [404],
  },
  {
    method: "patch",
    path: "/quizzes/{id}",
    responseExample: { ...QUIZ, favorite: true },
    tag: "Quizzes",
    summary: "Update a quiz",
    description:
      "Changes the fields you send and leaves the others as they are. `questions` replaces every question in the quiz, checked by the same rules as when creating one. `icon` sets the quiz's emoji icon, or removes it with null.",
    id: true,
    body: s.quizUpdate,
    example: { favorite: true },
    response: s.quiz,
    errors: [400, 404],
  },
  {
    method: "delete",
    path: "/quizzes/{id}",
    responseExample: { id: QUIZ.id, deleted: true },
    tag: "Quizzes",
    summary: "Move a quiz to the trash",
    description: TRASH,
    id: true,
    response: s.deleted,
    errors: [404],
  },
  {
    method: "get",
    path: "/search",
    responseExample: { data: [{ id: NOTE.id, title: NOTE.title, folder: "Biology 101", excerpt: "…Chlorophyll absorbs light, which splits water molecules…" }] },
    tag: "Search",
    summary: "Search notes",
    description: "Keyword search over the titles and text of your notes. Returns up to 6 best matches.",
    query: s.searchQuery,
    response: s.searchResults,
    errors: [400],
  },
  {
    method: "post",
    path: "/ask",
    responseExample: { answer: "Your note [Photosynthesis](https://example.com/documents/IAIEL5EeXZOblXUZFhfL) says the Calvin cycle takes place in the stroma and uses ATP and NADPH to fix CO₂ into sugar.", sources: [{ type: "document", id: NOTE.id, title: NOTE.title }], model: "openai/gpt-6-luna", usage_percent: 0.9 },
    tag: "AI",
    summary: "Ask NotePal AI",
    description:
      "Runs NotePal AI once and returns its answer. It can search and read your notes, decks and quizzes, and create notes, decks and quizzes when the question asks for one. Counts toward the account's daily AI usage limit by the tokens the model used: input tokens plus 5 times the output tokens, times the multiplier of the model chosen in Settings. Reading notes adds input tokens, so a question that reads long notes uses more. The response says what share of the limit was used in usage_percent. Doesn't count when that model runs on the account's own OpenAI, Anthropic or Google key. Can take up to a minute.",
    body: s.askBody,
    example: { question: "What do my notes say about the Calvin cycle?" },
    response: s.askResult,
    errors: [400, 402, 404],
  },
  {
    method: "get",
    path: "/usage",
    responseExample: { percent_left: 86, percent_used: 14, resets_at: "2026-12-08T00:00:00.000Z" },
    tag: "AI",
    summary: "Get the AI usage left today",
    response: s.usage,
  },
];

const ERRORS: Record<number, string> = {
  400: "The request isn't valid. `message` says which field.",
  401: "The API key is missing, wrong or revoked.",
  402: "Today's AI usage limit is reached.",
  404: "No such item (or it is in the trash).",
  429: "Rate limit reached. See the Retry-After header.",
};

const schemaOf = (schema: z.ZodType, io: "input" | "output") => {
  const json = z.toJSONSchema(schema, { io, unrepresentable: "any" }) as Record<
    string,
    unknown
  >;
  delete json.$schema;
  return json;
};

export function openApiDocument(origin: string) {
  const errorSchema = { $ref: "#/components/schemas/Error" };
  const errorResponse = (status: number) => ({
    description: ERRORS[status],
    content: { "application/json": { schema: errorSchema } },
  });

  const paths: Record<string, Record<string, unknown>> = {};
  for (const op of operations) {
    const query = op.query ? schemaOf(op.query, "input") : null;
    const properties = (query?.properties ?? {}) as Record<string, object>;
    const required = (query?.required ?? []) as string[];

    (paths[op.path] ??= {})[op.method] = {
      operationId: `${op.method}${op.path.replace(/[^a-z]+/gi, "_")}`.replace(/_$/, ""),
      tags: [op.tag],
      summary: op.summary,
      ...(op.description && { description: op.description }),
      parameters: [
        ...(op.id
          ? [{ name: "id", in: "path", required: true, schema: { type: "string" } }]
          : []),
        ...Object.entries(properties).map(([name, schema]) => {
          const { description, ...rest } = schema as { description?: string };
          return {
            name,
            in: "query",
            required: required.includes(name) && !("default" in rest),
            ...(description && { description }),
            schema: rest,
          };
        }),
      ],
      ...(op.body && {
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: schemaOf(op.body, "input"),
              ...(op.example !== undefined && { example: op.example }),
            },
          },
        },
      }),
      responses: {
        [op.status ?? 200]: {
          description: op.status === 201 ? "Created." : "OK.",
          content: {
            "application/json": {
              schema: schemaOf(op.response, "output"),
              example: op.responseExample,
            },
          },
        },
        ...Object.fromEntries(
          [...(op.errors ?? []), 401, 429]
            .sort()
            .map((status) => [status, errorResponse(status)])
        ),
      },
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "NotePal API",
      version: "1.0.0",
      description:
        "Read, write and organize your NotePal notes, folders, flashcard decks and quizzes, search them, and ask NotePal AI. Every request needs an API key from Settings > API keys, sent as a Bearer token, and only ever touches that account's data.",
    },
    servers: [{ url: `${origin}/api/v1` }],
    security: [{ apiKey: [] }],
    tags: [...new Set(operations.map((op) => op.tag))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: {
        apiKey: {
          type: "http",
          scheme: "bearer",
          description: "An API key, e.g. `Authorization: Bearer np_live_...`.",
        },
      },
      schemas: { Error: schemaOf(s.error, "output") },
    },
  };
}
