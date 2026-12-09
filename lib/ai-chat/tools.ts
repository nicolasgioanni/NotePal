import "server-only";

import type { FunctionTool } from "openai/resources/responses/responses";
import { userRef } from "@/lib/firebase-admin";
import type { TreeEntity } from "@/lib/query-keys";
import type { AiEditMode } from "@/lib/settings";
import {
  createFolderFor,
  folderOrNull,
  trashItemFor,
  updateItem,
  WorkspaceError,
} from "@/lib/workspace";
import {
  applyHunks,
  buildHunks,
  type FindReplace,
} from "@/lib/ai-chat/note-edit";
import { isEmojiIcon } from "@/lib/icon";
import type {
  ChatAction,
  ChatSource,
  ChatSourceType,
  Document,
  FlashcardDeck,
  Folder,
  NoteEdit,
  Quiz,
} from "@/models/types";

// The tools the workspace chat can call: look things up, create things
// (a note, a folder, a flashcard deck, a quiz), add to a note, and organize:
// rename, move, favorite, set an icon, delete. Nothing here removes what the
// user has written for good: delete_item moves the item to the trash, where
// it can be restored for 30 days.
//
// In the chat, the tools that change something (WRITE_TOOLS) follow the
// user's edit mode. In "ask" they change nothing: each call is kept as a
// proposal that the user accepts or rejects under the answer (a NoteEdit
// for edit_note, shown as a diff; a ChatAction for the others). In "auto"
// they are done as they are called, and kept the same way so the chat shows
// what changed.
//
// Security: every read starts from users/{userId}, and userId is the
// signed-in user's id from the session, fixed when the tools are created.
// The model only ever supplies search words or an item id, and an id is
// looked up inside that user's own collection, so another user's id simply
// isn't found. There is no vector store: notes are small enough to search by
// keyword and read whole.

const MAX_NOTE_CHARS = 16_000;
const MAX_LISTED = 200;
const MAX_HITS = 6;

const MAX_TITLE_CHARS = 200;
/** Longest Markdown one tool call may write. */
const MAX_WRITE_CHARS = 50_000;
/** Most find/replace pairs in one edit_note call. */
const MAX_EDITS = 30;

/** A string argument from the model, trimmed to a safe length. */
const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max).trim() : "";

/** Firestore auto ids. Rejects anything that could act as a path. */
const ITEM_ID = /^[A-Za-z0-9]{1,40}$/;

type Note = Document & { id: string };

/** The kinds of item a tool can name, and the collection each one is. */
const ENTITIES: Record<string, TreeEntity> = {
  note: "documents",
  folder: "folders",
  flashcard_deck: "flashcardDecks",
  quiz: "quizzes",
};
const NAMES: Record<string, string> = {
  note: "note",
  folder: "folder",
  flashcard_deck: "flashcard deck",
  quiz: "quiz",
};
/** The Firestore collection of each kind of item. */
const COLLECTIONS: Record<string, string> = {
  note: "documents",
  folder: "folders",
  flashcard_deck: "flashcard-decks",
  quiz: "quizzes",
};
const itemType = { type: "string", enum: Object.keys(ENTITIES) };

/** The tools that create or change something. */
export const WRITE_TOOLS = new Set([
  "create_note",
  "append_to_note",
  "edit_note",
  "create_flashcard_deck",
  "create_quiz",
  "create_folder",
  "move_item",
  "rename_item",
  "set_favorite",
  "set_icon",
  "delete_item",
]);

export const toolDefinitions: FunctionTool[] = [
  {
    type: "function",
    strict: true,
    name: "list_notes",
    description:
      "List the user's notes: id, title, emoji icon (null if it has none), folder (title and id) and length. Use it to see what exists or to find a note by title.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    type: "function",
    strict: true,
    name: "search_notes",
    description:
      "Keyword search over the titles and text of all the user's notes. Returns the best matches with short excerpts. It matches words literally, so pass a few distinctive keywords (not a sentence) and try synonyms or singular/plural forms if nothing is found.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keywords to look for." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "read_note",
    description:
      "Read the full Markdown of one note by id. Read a note before quoting or summarizing it.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "list_study_sets",
    description:
      "List the user's flashcard decks and quizzes: id, title, emoji icon (null if it has none), folder id and size.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    type: "function",
    strict: true,
    name: "read_flashcard_deck",
    description: "Read the cards (front and back) of one flashcard deck.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "read_quiz",
    description: "Read the questions and answers of one quiz.",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "list_folders",
    description:
      "List the user's folders: id, title, emoji icon (null if it has none) and the id of the folder each one is in (null at the top level).",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    type: "function",
    strict: true,
    name: "create_note",
    description:
      "Create a new note for the user. Only when they ask for one. Returns its id.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        markdown: {
          type: "string",
          description: "The note's content in Markdown, without the title.",
        },
      },
      required: ["title", "markdown"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "append_to_note",
    description:
      "Add Markdown to the end of an existing note. Only when the user asks. What is already in the note is kept.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        markdown: { type: "string" },
      },
      required: ["id", "markdown"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "edit_note",
    description:
      "Propose changes to text that is already in a note: fix, rewrite, shorten, remove or insert. Nothing is saved by this tool. The user sees the proposal in the chat as a diff and accepts or rejects it. Read the note first. Put every change to one note in a single call.",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        summary: {
          type: "string",
          description: "One short sentence saying what the edits change.",
        },
        edits: {
          type: "array",
          description:
            "Each edit replaces one passage. Keep passages small: a sentence, a line or a paragraph.",
          items: {
            type: "object",
            properties: {
              find: {
                type: "string",
                description:
                  "Text copied exactly from the note's Markdown, enough of it to match one place only.",
              },
              replace: {
                type: "string",
                description:
                  "What to put in its place. Empty to remove the text. To insert, repeat the found text and add the new text before or after it.",
              },
            },
            required: ["find", "replace"],
            additionalProperties: false,
          },
        },
      },
      required: ["id", "summary", "edits"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "create_flashcard_deck",
    description:
      "Create a flashcard deck for the user. Only when they ask for one. Returns its id.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        cards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              front: { type: "string" },
              back: { type: "string" },
            },
            required: ["front", "back"],
            additionalProperties: false,
          },
        },
      },
      required: ["title", "cards"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "create_quiz",
    description:
      "Create a multiple-choice quiz for the user. Only when they ask for one. Returns its id.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              answer: { type: "string", description: "The correct answer." },
              wrong_answers: {
                type: "array",
                items: { type: "string" },
                description: "One to three plausible wrong answers.",
              },
            },
            required: ["question", "answer", "wrong_answers"],
            additionalProperties: false,
          },
        },
      },
      required: ["title", "questions"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "create_folder",
    description:
      "Create a folder for the user. Only when they ask for one. Returns its id.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        parent_folder_id: {
          type: "string",
          description:
            "The id of the folder to put it in, or an empty string for the top level.",
        },
      },
      required: ["title", "parent_folder_id"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "move_item",
    description:
      "Move a note, folder, flashcard deck or quiz into a folder, or to the top level. Only when the user asks.",
    parameters: {
      type: "object",
      properties: {
        type: itemType,
        id: { type: "string" },
        folder_id: {
          type: "string",
          description:
            "The id of the folder to move it into, or an empty string for the top level.",
        },
      },
      required: ["type", "id", "folder_id"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "rename_item",
    description:
      "Change the title of a note, folder, flashcard deck or quiz. Only when the user asks.",
    parameters: {
      type: "object",
      properties: {
        type: itemType,
        id: { type: "string" },
        title: { type: "string" },
      },
      required: ["type", "id", "title"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "set_favorite",
    description:
      "Add a note, flashcard deck or quiz to the user's Favorites, or take it out. Only when the user asks. Folders can't be favorites.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["note", "flashcard_deck", "quiz"] },
        id: { type: "string" },
        favorite: { type: "boolean" },
      },
      required: ["type", "id", "favorite"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "set_icon",
    description:
      "Set or remove the emoji icon of a note, folder, flashcard deck or quiz. Only when the user asks.",
    parameters: {
      type: "object",
      properties: {
        type: itemType,
        id: { type: "string" },
        icon: {
          type: "string",
          description: "A single emoji, or an empty string to remove the icon.",
        },
      },
      required: ["type", "id", "icon"],
      additionalProperties: false,
    },
  },
  {
    type: "function",
    strict: true,
    name: "delete_item",
    description:
      "Move a note, folder, flashcard deck or quiz to the trash. Only when the user asks for that item to be deleted. A folder takes everything inside it along. The user can restore it from the trash in the app for 30 days.",
    parameters: {
      type: "object",
      properties: {
        type: itemType,
        id: { type: "string" },
      },
      required: ["type", "id"],
      additionalProperties: false,
    },
  },
];

/** Added to a write tool's description when its calls are only proposals. */
const ONLY_PROPOSES =
  " In this chat the call changes nothing: the user sees it as a proposal and accepts or rejects it, so it returns no id.";

/** What a write tool answers when its call was kept as a proposal. */
const PROPOSED = {
  proposed: true,
  note: "Nothing has changed yet. The user now sees this as a proposal and decides whether to accept it.",
};

/** edit_note's description when its changes are saved without asking. */
const EDIT_NOTE_APPLIES =
  "Change text that is already in a note: fix, rewrite, shorten, remove or insert. The change is saved at once. Read the note first and copy each \"find\" passage exactly from it. Put every change to one note in a single call.";

const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1);

const count = (haystack: string, needle: string) =>
  haystack.split(needle).length - 1;

/** A few lines of the note around the first place a search word appears. */
const excerpt = (markdown: string, terms: string[]) => {
  const lower = markdown.toLowerCase();
  const at = terms
    .map((term) => lower.indexOf(term))
    .filter((index) => index >= 0)
    .sort((a, b) => a - b)[0];
  if (at === undefined) return markdown.slice(0, 240).trim();
  const start = Math.max(0, at - 120);
  const end = Math.min(markdown.length, at + 280);
  return (
    (start > 0 ? "…" : "") +
    markdown.slice(start, end).trim() +
    (end < markdown.length ? "…" : "")
  );
};

export type WorkspaceTools = ReturnType<typeof createWorkspaceTools>;

/**
 * The tools, bound to one user for the length of one request. `mode` is the
 * chat's edit mode: with "ask" the write tools only propose their changes,
 * with "auto" they make them and keep a record for the chat to show.
 * Without a mode they simply make them: the MCP server works that way,
 * since an MCP client asks its user to approve each tool call before it is
 * made, and so does the API.
 */
export function createWorkspaceTools(
  userId: string,
  options: { mode?: AiEditMode } = {}
) {
  const asks = options.mode === "ask";
  const user = userRef(userId);
  const sources = new Map<string, ChatSource>();
  const touch = (source: ChatSource) =>
    sources.set(`${source.type}/${source.id}`, source);
  /**
   * Edits made during this request: proposals for the user to accept or
   * reject, or, outside the "ask" mode, changes that are already in the note.
   */
  const proposed: NoteEdit[] = [];
  /** The same for the other write tools' calls. */
  const actions: ChatAction[] = [];

  // Loaded at most once per request, however many tools need them.
  let notes: Promise<Note[]> | undefined;
  const allNotes = () =>
    (notes ??= user
      .collection("documents")
      .get()
      .then((snapshot) =>
        snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }) as Note)
          // Notes in the trash are out of the chat's reach.
          .filter((note) => !note.deletedAt)
      ));

  let folders: Promise<Map<string, string>> | undefined;
  const folderTitles = () =>
    (folders ??= user
      .collection("folders")
      .get()
      .then(
        (snapshot) =>
          new Map(
            snapshot.docs.map((doc) => [doc.id, (doc.data() as Folder).title])
          )
      ));

  const folderOf = async (note: Pick<Document, "parentFolderId">) =>
    (note.parentFolderId &&
      (await folderTitles()).get(note.parentFolderId)) ||
    null;

  /** One item from one of this user's collections, or null. */
  const getOwn = async <T>(collection: string, id: unknown) => {
    if (typeof id !== "string" || !ITEM_ID.test(id)) return null;
    const snapshot = await user.collection(collection).doc(id).get();
    // (Items in the trash count as gone.)
    return snapshot.exists && !snapshot.data()?.deletedAt
      ? (snapshot.data() as T)
      : null;
  };

  const readNote = async (id: unknown) => {
    const note = await getOwn<Document>("documents", id);
    if (!note) return null;
    const title = note.title || "Untitled";
    touch({ type: "document", id: id as string, title });
    const markdown = note.markdown || "";
    return {
      id: id as string,
      title,
      folder: await folderOf(note),
      content: markdown.slice(0, MAX_NOTE_CHARS),
      ...(markdown.length > MAX_NOTE_CHARS && { truncated: true }),
    };
  };

  /**
   * Renames, moves or favorites one item, or changes its icon, for the tools
   * that do those.
   */
  const change = async (
    type: unknown,
    id: unknown,
    changes: Parameters<typeof updateItem>[3],
    done: string
  ) => {
    const entity = ENTITIES[String(type)];
    if (!entity) return { error: "Unknown type of item." };
    try {
      if (!(await updateItem(userId, entity, String(id), changes))) {
        return { error: `No ${NAMES[String(type)]} with that id.` };
      }
    } catch (error) {
      // E.g. a folder that doesn't exist, a folder moved into itself, or an
      // icon that isn't one emoji.
      if (error instanceof WorkspaceError) return { error: error.message };
      throw error;
    }
    notes = folders = undefined;
    return { [done]: true, id };
  };

  const handlers: Record<
    string,
    (args: Record<string, unknown>) => Promise<unknown>
  > = {
    list_notes: async () => {
      const list = await allNotes();
      return {
        total: list.length,
        notes: await Promise.all(
          list.slice(0, MAX_LISTED).map(async (note) => ({
            id: note.id,
            title: note.title || "Untitled",
            icon: note.icon ?? null,
            folder: await folderOf(note),
            folder_id: note.parentFolderId ?? null,
            characters: note.markdown?.length ?? 0,
          }))
        ),
      };
    },

    search_notes: async ({ query }) => {
      const terms = [...new Set(words(String(query ?? "")))].slice(0, 12);
      if (terms.length === 0) return { error: "Pass at least one keyword." };

      const hits = (await allNotes())
        .map((note) => {
          const title = (note.title || "").toLowerCase();
          const text = (note.markdown || "").toLowerCase();
          let score = 0;
          let matched = 0;
          for (const term of terms) {
            // A word in the title counts for more than one in the text.
            const points =
              count(title, term) * 5 + Math.min(count(text, term), 10);
            if (points > 0) matched++;
            score += points;
          }
          // Notes that match more of the words come first.
          return { note, score: score * matched };
        })
        .filter((hit) => hit.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_HITS);

      return {
        results: await Promise.all(
          hits.map(async ({ note }) => ({
            id: note.id,
            title: note.title || "Untitled",
            folder: await folderOf(note),
            excerpt: excerpt(note.markdown || "", terms),
          }))
        ),
      };
    },

    read_note: async ({ id }) =>
      (await readNote(id)) ?? { error: "No note with that id." },

    list_study_sets: async () => {
      const [decks, quizzes] = await Promise.all([
        user.collection("flashcard-decks").get(),
        user.collection("quizzes").get(),
      ]);
      /** Not in the trash. */
      const inUse = (docs: typeof decks.docs) =>
        docs.filter((doc) => !doc.data().deletedAt);
      return {
        flashcard_decks: inUse(decks.docs).slice(0, MAX_LISTED).map((doc) => {
          const deck = doc.data() as FlashcardDeck;
          return {
            id: doc.id,
            title: deck.title,
            icon: deck.icon ?? null,
            folder_id: deck.parentFolderId ?? null,
            cards: deck.flashcards?.length ?? 0,
          };
        }),
        quizzes: inUse(quizzes.docs).slice(0, MAX_LISTED).map((doc) => {
          const quiz = doc.data() as Quiz;
          return {
            id: doc.id,
            title: quiz.title,
            icon: quiz.icon ?? null,
            folder_id: quiz.parentFolderId ?? null,
            questions: quiz.questions?.length ?? 0,
          };
        }),
      };
    },

    read_flashcard_deck: async ({ id }) => {
      const deck = await getOwn<FlashcardDeck>("flashcard-decks", id);
      if (!deck) return { error: "No flashcard deck with that id." };
      touch({ type: "flashcards", id: id as string, title: deck.title });
      return {
        id,
        title: deck.title,
        cards: (deck.flashcards ?? [])
          .slice(0, 100)
          .map(({ front, back }) => ({ front, back })),
      };
    },

    read_quiz: async ({ id }) => {
      const quiz = await getOwn<Quiz>("quizzes", id);
      if (!quiz) return { error: "No quiz with that id." };
      touch({ type: "quiz", id: id as string, title: quiz.title });
      return {
        id,
        title: quiz.title,
        questions: (quiz.questions ?? [])
          .slice(0, 50)
          .map(({ question, answer, false_answers }) => ({
            question,
            answer,
            wrong_answers: false_answers,
          })),
      };
    },

    list_folders: async () => {
      const snapshot = await user.collection("folders").get();
      return {
        folders: snapshot.docs
          .filter((doc) => !doc.data().deletedAt)
          .slice(0, MAX_LISTED)
          .map((doc) => {
            const folder = doc.data() as Folder;
            return {
              id: doc.id,
              title: folder.title || "Untitled",
              icon: folder.icon ?? null,
              parent_folder_id: folder.parentFolderId ?? null,
            };
          }),
      };
    },

    // --- Actions. Like the reads, they only ever write under this user. ---

    create_note: async ({ title, markdown }) => {
      const ref = await user.collection("documents").add({
        title: text(title, MAX_TITLE_CHARS) || "Untitled",
        userId,
        parentFolderId: null,
        markdown: text(markdown, MAX_WRITE_CHARS),
        createdAt: new Date(),
      });
      notes = undefined;
      return { created: true, id: ref.id };
    },

    append_to_note: async ({ id, markdown }) => {
      const note = await getOwn<Document>("documents", id);
      if (!note) return { error: "No note with that id." };
      const added = text(markdown, MAX_WRITE_CHARS);
      if (!added.trim()) return { error: "Nothing to add." };
      await user
        .collection("documents")
        .doc(id as string)
        .update({
          markdown: [note.markdown?.trimEnd(), added].filter(Boolean).join("\n\n"),
        });
      notes = undefined;
      touch({ type: "document", id: id as string, title: note.title || "Untitled" });
      return { appended: true, id };
    },

    edit_note: async ({ id, summary, edits }) => {
      const note = await getOwn<Document>("documents", id);
      if (!note) return { error: "No note with that id." };
      const pairs: FindReplace[] = (Array.isArray(edits) ? edits : [])
        .slice(0, MAX_EDITS)
        .map((edit) => ({
          // Not trimmed: the text has to match the note exactly.
          find: String(edit?.find ?? "").slice(0, MAX_WRITE_CHARS),
          replace: String(edit?.replace ?? "").slice(0, MAX_WRITE_CHARS),
        }));
      if (pairs.length === 0) return { error: "Pass at least one edit." };
      const result = buildHunks(note.markdown || "", pairs);
      if ("error" in result) return result;

      const title = note.title || "Untitled";
      const edit: NoteEdit = {
        id: crypto.randomUUID(),
        noteId: id as string,
        title,
        summary: text(summary, 300),
        hunks: result.hunks,
        status: "pending",
      };
      if (!asks) {
        const markdown = applyHunks(note.markdown || "", result.hunks);
        if (markdown === null) return { error: "The edit couldn't be applied." };
        await user
          .collection("documents")
          .doc(id as string)
          .update({ markdown, updatedAt: new Date() });
        notes = undefined;
        // Kept, so the chat can still show what was changed.
        proposed.push({ ...edit, status: "accepted", auto: true });
        touch({ type: "document", id: id as string, title });
        return { edited: true, id, changes: result.hunks.length };
      }
      proposed.push(edit);
      touch({ type: "document", id: id as string, title });
      return {
        proposed: true,
        id,
        note: "The note is unchanged. The user now sees this edit as a diff and decides whether to accept it.",
      };
    },

    create_flashcard_deck: async ({ title, cards }) => {
      const flashcards = (Array.isArray(cards) ? cards : [])
        .slice(0, 50)
        .map((card) => ({
          id: crypto.randomUUID(),
          front: text(card?.front, 500),
          back: text(card?.back, 500),
        }))
        .filter((card) => card.front && card.back);
      if (flashcards.length === 0) return { error: "A deck needs cards." };
      const ref = await user.collection("flashcard-decks").add({
        title: text(title, MAX_TITLE_CHARS) || "Untitled",
        userId,
        parentFolderId: null,
        createdAt: new Date(),
        flashcards,
      });
      return { created: true, id: ref.id, cards: flashcards.length };
    },

    create_quiz: async ({ title, questions }) => {
      const list = (Array.isArray(questions) ? questions : [])
        .slice(0, 30)
        .map((item) => ({
          id: crypto.randomUUID(),
          question: text(item?.question, 500),
          answer: text(item?.answer, 300),
          false_answers: (Array.isArray(item?.wrong_answers)
            ? item.wrong_answers
            : []
          )
            .slice(0, 3)
            .map((wrong: unknown) => text(wrong, 300))
            .filter(Boolean),
        }))
        .filter((q) => q.question && q.answer && q.false_answers.length > 0);
      if (list.length === 0) return { error: "A quiz needs questions." };
      const ref = await user.collection("quizzes").add({
        title: text(title, MAX_TITLE_CHARS) || "Untitled",
        userId,
        parentFolderId: null,
        createdAt: new Date(),
        version: 0,
        questions: list,
      });
      return { created: true, id: ref.id, questions: list.length };
    },

    create_folder: async ({ title, parent_folder_id }) => {
      const parent = text(parent_folder_id, 64);
      const parentFolderId = await folderOrNull(userId, parent);
      if (parent && !parentFolderId) return { error: "No folder with that id." };
      const id = await createFolderFor(userId, {
        title: text(title, MAX_TITLE_CHARS) || "Untitled",
        parentFolderId,
      });
      folders = undefined;
      return { created: true, id };
    },

    move_item: async ({ type, id, folder_id }) =>
      change(type, id, { parentFolderId: text(folder_id, 64) || null }, "moved"),

    rename_item: async ({ type, id, title }) => {
      const name = text(title, MAX_TITLE_CHARS);
      if (!name) return { error: "A title can't be empty." };
      return change(type, id, { title: name }, "renamed");
    },

    set_favorite: async ({ type, id, favorite }) =>
      type === "folder"
        ? { error: "Folders can't be favorites." }
        : change(type, id, { favorite: favorite === true }, "updated"),

    // An empty string removes the icon, as null does in the REST API.
    // updateItem refuses anything that isn't one emoji.
    set_icon: async ({ type, id, icon }) =>
      change(
        type,
        id,
        { icon: icon == null ? null : String(icon).trim() || null },
        "updated"
      ),

    delete_item: async ({ type, id }) => {
      const entity = ENTITIES[String(type)];
      if (!entity) return { error: "Unknown type of item." };
      if (!(await trashItemFor(userId, entity, String(id)))) {
        return { error: `No ${NAMES[String(type)]} with that id.` };
      }
      notes = folders = undefined;
      return {
        deleted: true,
        id,
        note: "It is in the trash, where the user can restore it for 30 days.",
      };
    },
  };

  /** "the note “Cell Structure”", or the error to give the model. */
  const named = async (type: unknown, id: unknown) => {
    const kind = String(type);
    if (!COLLECTIONS[kind]) return { error: "Unknown type of item." };
    const item = await getOwn<{ title?: string }>(COLLECTIONS[kind], id);
    return item
      ? `the ${NAMES[kind]} “${item.title || "Untitled"}”`
      : { error: `No ${NAMES[kind]} with that id.` };
  };

  /**
   * One sentence saying what a write tool's call does, for the card the
   * chat shows, or the error to give the model when the call can't work
   * (so that a proposal the user accepts can be carried out).
   */
  const summarize = async (
    name: string,
    args: Record<string, unknown>
  ): Promise<string | { error: string }> => {
    const title = text(args.title, MAX_TITLE_CHARS) || "Untitled";
    if (name === "create_note") return `Create the note “${title}”`;
    if (name === "create_flashcard_deck" || name === "create_quiz") {
      const list = name === "create_quiz" ? args.questions : args.cards;
      const count = Array.isArray(list) ? list.length : 0;
      const [kind, unit] =
        name === "create_quiz" ? ["quiz", "question"] : ["flashcard deck", "card"];
      if (count === 0) return { error: `A ${kind} needs ${unit}s.` };
      return `Create the ${kind} “${title}” with ${count} ${unit}${count === 1 ? "" : "s"}`;
    }
    if (name === "create_folder") {
      const parent = text(args.parent_folder_id, 64);
      const inside = parent ? await named("folder", parent) : null;
      if (inside && typeof inside !== "string") return inside;
      return `Create the folder “${title}”${inside ? ` in ${inside}` : ""}`;
    }
    if (name === "append_to_note") {
      if (!text(args.markdown, MAX_WRITE_CHARS)) return { error: "Nothing to add." };
      const note = await named("note", args.id);
      return typeof note === "string" ? `Add to the end of ${note}` : note;
    }

    // The rest act on one existing item.
    const item = await named(args.type, args.id);
    if (typeof item !== "string") return item;
    if (name === "move_item") {
      const folder = text(args.folder_id, 64);
      const into = folder ? await named("folder", folder) : null;
      if (into && typeof into !== "string") return into;
      return `Move ${item} ${into ? `into ${into}` : "to the top level"}`;
    }
    if (name === "rename_item") {
      const to = text(args.title, MAX_TITLE_CHARS);
      return to ? `Rename ${item} to “${to}”` : { error: "A title can't be empty." };
    }
    if (name === "set_favorite") {
      if (args.type === "folder") return { error: "Folders can't be favorites." };
      return args.favorite === true
        ? `Add ${item} to Favorites`
        : `Remove ${item} from Favorites`;
    }
    if (name === "set_icon") {
      const icon = args.icon == null ? "" : String(args.icon).trim();
      if (icon && !isEmojiIcon(icon)) return { error: "An icon is a single emoji." };
      return icon ? `Set the icon of ${item} to ${icon}` : `Remove the icon of ${item}`;
    }
    return `Move ${item} to the trash${
      args.type === "folder" ? ", with everything inside it" : ""
    }`;
  };

  return {
    /** Whether the write tools only propose their changes (see above). */
    asks,

    /** The tools as a model is offered them. */
    definitions: toolDefinitions.map((tool) => {
      if (!WRITE_TOOLS.has(tool.name)) return tool;
      if (tool.name === "edit_note") {
        return asks ? tool : { ...tool, description: EDIT_NOTE_APPLIES };
      }
      return asks
        ? { ...tool, description: tool.description + ONLY_PROPOSES }
        : tool;
    }),

    /** Runs a tool with arguments that are already an object. */
    async call(name: string, args: Record<string, unknown>): Promise<unknown> {
      const handler = handlers[name];
      if (!handler) return { error: `Unknown tool: ${name}` };
      try {
        // In the chat, a change is proposed or kept on record. (edit_note
        // does that itself: its record is a diff.)
        if (options.mode && WRITE_TOOLS.has(name) && name !== "edit_note") {
          const summary = await summarize(name, args ?? {});
          if (typeof summary !== "string") return summary;
          const action: ChatAction = {
            id: crypto.randomUUID(),
            tool: name,
            input: JSON.stringify(args ?? {}),
            summary,
            status: "pending",
          };
          if (asks) {
            actions.push(action);
            return PROPOSED;
          }
          const result = (await handler(args ?? {})) as {
            error?: string;
            created?: boolean;
            id?: string;
          };
          if (!result.error) {
            actions.push({
              ...action,
              status: "accepted",
              auto: true,
              ...(result.created && result.id && { resultId: result.id }),
            });
          }
          return result;
        }
        return await handler(args ?? {});
      } catch (error) {
        console.error(`Tool ${name} failed:`, error);
        return { error: "The tool failed. Try another way." };
      }
    },

    /** Runs a tool call from the model and returns its result as JSON. */
    async run(name: string, rawArguments: string) {
      let args: Record<string, unknown>;
      try {
        args = rawArguments ? JSON.parse(rawArguments) : {};
      } catch {
        return JSON.stringify({ error: "The tool's arguments weren't valid JSON." });
      }
      return JSON.stringify(await this.call(name, args));
    },

    /** A short line for the UI about what a tool call is doing. */
    describe(name: string, rawArguments: string) {
      if (name === "search_notes") {
        try {
          const query = String(JSON.parse(rawArguments).query ?? "").trim();
          if (query) return `Searching your notes for “${query.slice(0, 60)}”`;
        } catch {}
        return "Searching your notes";
      }
      if (name === "read_note") return "Reading a note";
      if (name === "read_flashcard_deck") return "Reading a flashcard deck";
      if (name === "read_quiz") return "Reading a quiz";
      if (name === "create_note") return "Creating a note";
      if (name === "append_to_note") return "Adding to a note";
      if (name === "edit_note") return asks ? "Preparing an edit" : "Editing a note";
      if (asks && WRITE_TOOLS.has(name)) return "Preparing a change";
      if (name === "create_flashcard_deck") return "Creating a flashcard deck";
      if (name === "create_quiz") return "Creating a quiz";
      if (name === "list_study_sets") return "Looking at your study sets";
      if (name === "list_folders") return "Looking at your folders";
      if (name === "create_folder") return "Creating a folder";
      if (name === "move_item") return "Moving an item";
      if (name === "rename_item") return "Renaming an item";
      if (name === "set_favorite") return "Updating your favorites";
      if (name === "set_icon") return "Changing an icon";
      if (name === "delete_item") return "Moving an item to the trash";
      return "Looking through your notes";
    },

    /**
     * Items the user attached or @-mentioned: read in full, counted as
     * sources, and returned as text to put in front of their message.
     */
    async readAttached(items: { type: ChatSourceType; id: string }[]) {
      const read = await Promise.all(
        items.map(async ({ type, id }) => {
          if (type === "document") {
            const note = await readNote(id);
            return note && { type, id, title: note.title, text: note.content };
          }
          const result = (await handlers[
            type === "flashcards" ? "read_flashcard_deck" : "read_quiz"
          ]({ id })) as { title?: string; error?: string };
          if (!result.title) return null;
          const { title, ...content } = result;
          return { type, id, title, text: JSON.stringify(content) };
        })
      );
      return read.filter((item) => item !== null);
    },

    /** Everything read so far. */
    sources: () => [...sources.values()],

    /** Note edits proposed (or, in the "auto" mode, made) so far. */
    edits: () => [...proposed],

    /** The other changes proposed or made so far. */
    actions: () => [...actions],
  };
}
