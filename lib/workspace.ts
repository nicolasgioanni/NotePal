import "server-only";

import { FieldValue, type WriteBatch } from "firebase-admin/firestore";
import { adminDb, newDocId, userRef } from "@/lib/firebase-admin";
import { isEmojiIcon } from "@/lib/icon";
import {
  collectionNames,
  treeEntities,
  type TreeEntity,
} from "@/lib/query-keys";
import { LIMITS, parseQuestion } from "@/lib/quiz";
import type {
  Document,
  DocumentCreateData,
  Flashcard,
  FlashcardDeck,
  FlashcardDeckCreateData,
  Folder,
  FolderCreateData,
  Question,
  Quiz,
  QuizCreateData,
} from "@/models/types";

// Reads and writes of one user's workspace, by user id. The server actions
// in db/firebase/ call these with the session's user, and the REST API
// (/api/v1) with the owner of the API key. Not a "use server" file: these
// take a user id, so they must never be callable from the client.

/** Firestore ids. Rejects anything that could act as a path. */
const ITEM_ID = /^[A-Za-z0-9_-]{1,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Stored<T> = T & { id: string };

const collection = (userId: string, name: string) =>
  userRef(userId).collection(name);

/** Every item of a collection that isn't in the trash, newest first. */
const listOf = async <T extends { createdAt: Date; deletedAt?: Date | null }>(
  userId: string,
  name: string
) => {
  const snapshot = await collection(userId, name).get();
  return snapshot.docs
    .map((doc) => ({ ...(doc.data() as T), id: doc.id }))
    .filter((item) => !item.deletedAt)
    .sort((a, b) => millis(b.createdAt) - millis(a.createdAt));
};

/** One item, or null if it doesn't exist, is in the trash, or the id is malformed. */
const getOf = async <T extends { deletedAt?: Date | null }>(
  userId: string,
  name: string,
  id: string
): Promise<Stored<T> | null> => {
  if (!ITEM_ID.test(id)) return null;
  const snapshot = await collection(userId, name).doc(id).get();
  const data = snapshot.data() as T | undefined;
  return data && !data.deletedAt ? { ...data, id: snapshot.id } : null;
};

/** Firestore returns Timestamps where the types say Date. */
export const millis = (value: unknown) =>
  value instanceof Date
    ? value.getTime()
    : typeof (value as { toMillis?: unknown })?.toMillis === "function"
      ? (value as { toMillis: () => number }).toMillis()
      : 0;

/** A folder of the user's that exists and isn't in the trash, or null. */
export const folderOrNull = async (userId: string, folderId?: string | null) => {
  if (!folderId) return null;
  return (await getOf<Folder>(userId, "folders", folderId)) ? folderId : null;
};

/** A request that can't be carried out, with a message for whoever sent it. */
export class WorkspaceError extends Error {}

// --- Any item: move, favorite, trash ---

/**
 * Moves an item (note, folder, deck or quiz) to a folder, or to the top
 * level with `null`. With `order` it also takes that position among its
 * siblings (see lib/order.ts); without, it keeps the key it had.
 *
 * Everything is looked up under the user's own collections, so the target
 * can't be someone else's folder. It also can't be a folder in the trash,
 * and a folder can't go into itself or into anything inside it.
 */
export const moveItemTo = async (
  userId: string,
  entity: TreeEntity,
  id: string,
  parentFolderId: string | null,
  order?: string
) => {
  if (!ITEM_ID.test(id)) throw new WorkspaceError("Item not found.");
  if (parentFolderId !== null && !ITEM_ID.test(parentFolderId)) {
    throw new WorkspaceError("No folder with that id.");
  }
  const ref = collection(userId, collectionNames[entity]).doc(id);
  const folders = collection(userId, collectionNames.folders);

  // A transaction, so two moves at once can't end up as a loop of folders.
  await adminDb().runTransaction(async (transaction) => {
    const item = await transaction.get(ref);
    if (!item.exists || item.data()?.deletedAt) {
      throw new WorkspaceError("Item not found.");
    }

    if (parentFolderId) {
      const target = await transaction.get(folders.doc(parentFolderId));
      if (!target.exists || target.data()?.deletedAt) {
        throw new WorkspaceError("No folder with that id.");
      }

      if (entity === "folders") {
        // Walk up from the target: the folder being moved must not be there.
        const seen = new Set<string>();
        let folder = target;
        while (true) {
          if (folder.id === id) {
            throw new WorkspaceError("A folder can't be moved into itself or into a folder inside it.");
          }
          seen.add(folder.id);
          const parentId: unknown = folder.data()?.parentFolderId;
          if (
            typeof parentId !== "string" ||
            !ITEM_ID.test(parentId) ||
            seen.has(parentId)
          ) {
            break;
          }
          folder = await transaction.get(folders.doc(parentId));
          if (!folder.exists) break;
        }
      }
    }

    transaction.update(ref, {
      parentFolderId,
      ...(order !== undefined && { order }),
    });
  });
};

type Write = (batch: WriteBatch) => void;

/**
 * Moves an item to the trash, where it stays for 30 days and can be restored
 * in the app. A folder takes everything inside it along (see
 * db/firebase/trash.ts for how the trash works). False if there is no such
 * item.
 */
export const trashItemFor = async (
  userId: string,
  entity: TreeEntity,
  id: string
) => {
  if (!ITEM_ID.test(id)) return false;
  const user = userRef(userId);
  const ref = user.collection(collectionNames[entity]).doc(id);

  const snapshot = await ref.get();
  if (!snapshot.exists) return false;
  if (snapshot.data()?.deletedAt) return true;

  const deletedAt = new Date();
  const writes: Write[] = [
    (batch) =>
      batch.update(ref, { deletedAt, trashedWith: FieldValue.delete() }),
  ];

  if (entity === "folders") {
    const collect = async (folderId: string) => {
      const children = await Promise.all(
        treeEntities.map((child) =>
          user
            .collection(collectionNames[child])
            .where("parentFolderId", "==", folderId)
            .get()
        )
      );
      const subfolders: string[] = [];
      children.forEach((list, index) =>
        list.docs.forEach((child) => {
          // Already in the trash on its own: it stays a separate entry.
          if (child.data().deletedAt) return;
          writes.push((batch) =>
            batch.update(child.ref, { deletedAt, trashedWith: id })
          );
          if (treeEntities[index] === "folders") subfolders.push(child.id);
        })
      );
      await Promise.all(subfolders.map(collect));
    };
    await collect(id);
  }

  // A batch holds at most 500 writes.
  for (let i = 0; i < writes.length; i += 500) {
    const batch = adminDb().batch();
    writes.slice(i, i + 500).forEach((write) => write(batch));
    await batch.commit();
  }
  return true;
};

/** What can change on any item. Folders have no favorite. */
export type ItemChanges = {
  title?: string;
  /** Null moves it to the top level. */
  parentFolderId?: string | null;
  favorite?: boolean;
  /** A single emoji. Null removes it. */
  icon?: string | null;
};

/**
 * Changes an item's title, folder, favorite or icon, plus `fields` of its
 * own kind. The caller has checked that the item exists.
 */
const changeItem = async (
  userId: string,
  entity: TreeEntity,
  id: string,
  changes: ItemChanges,
  fields: Record<string, unknown> = {}
) => {
  // Checked before anything is written, so a request with a bad icon
  // changes nothing.
  if (changes.icon != null && !isEmojiIcon(changes.icon)) {
    throw new WorkspaceError("The icon has to be a single emoji.");
  }
  if (changes.parentFolderId !== undefined) {
    await moveItemTo(userId, entity, id, changes.parentFolderId);
  }
  const update = {
    ...(changes.title !== undefined && { title: changes.title }),
    ...(changes.favorite !== undefined &&
      entity !== "folders" && {
        favoritedAt: changes.favorite ? Date.now() : null,
      }),
    ...(changes.icon !== undefined && {
      icon: changes.icon ?? FieldValue.delete(),
    }),
    ...fields,
  };
  if (Object.keys(update).length > 0) {
    await collection(userId, collectionNames[entity]).doc(id).update(update);
  }
};

/**
 * Renames, moves or favorites any item, or changes its icon. False if there
 * is no such item.
 */
export const updateItem = async (
  userId: string,
  entity: TreeEntity,
  id: string,
  changes: ItemChanges
) => {
  if (!(await getOf(userId, collectionNames[entity], id))) return false;
  await changeItem(userId, entity, id, changes);
  return true;
};

// --- Notes ---

export const listNotes = (userId: string) =>
  listOf<Document>(userId, "documents");

export const getNote = (userId: string, id: string) =>
  getOf<Document>(userId, "documents", id);

/** Creates a note and returns its id (the client's own id, if it sent one). */
export const createNote = async (userId: string, data?: DocumentCreateData) => {
  const id = newDocId(data?.id);
  await collection(userId, "documents")
    .doc(id)
    .create({
      title: data?.title || "Untitled",
      userId,
      parentFolderId: data?.parentFolderId || null,
      markdown: data?.markdown || "",
      createdAt: new Date(),
      // A new note is opened straight away.
      lastOpenedAt: Date.now(),
    });
  return id;
};

/** Changes a note. False if there is no such note. */
export const updateNote = async (
  userId: string,
  id: string,
  data: ItemChanges & { markdown?: string }
) => {
  if (!(await getNote(userId, id))) return false;
  const edited = data.title !== undefined || data.markdown !== undefined;
  await changeItem(userId, "documents", id, data, {
    ...(data.markdown !== undefined && { markdown: data.markdown }),
    ...(edited && { updatedAt: new Date() }),
  });
  return true;
};

// --- Folders ---

export const listFolders = (userId: string) =>
  listOf<Folder>(userId, "folders");

export const getFolder = (userId: string, id: string) =>
  getOf<Folder>(userId, "folders", id);

/** Creates a folder and returns its id (the client's own id, if it sent one). */
export const createFolderFor = async (
  userId: string,
  data?: FolderCreateData
) => {
  const id = newDocId(data?.id);
  await collection(userId, "folders")
    .doc(id)
    .create({
      title: data?.title || "Untitled",
      userId,
      parentFolderId: data?.parentFolderId || null,
      createdAt: new Date(),
    });
  return id;
};

// --- Flashcard decks ---

export const listDecks = (userId: string) =>
  listOf<FlashcardDeck>(userId, "flashcard-decks");

export const getDeck = (userId: string, id: string) =>
  getOf<FlashcardDeck>(userId, "flashcard-decks", id);

export const createDeck = async (
  userId: string,
  data: FlashcardDeckCreateData
) => {
  const ref = await collection(userId, "flashcard-decks").add({
    title: data.title,
    parentFolderId: data.parentFolderId || null,
    userId,
    createdAt: new Date(),
    flashcards: data.flashcards,
  });
  return ref.id;
};

/** Changes a deck. `cards` replaces all of its cards. False if there is no such deck. */
export const updateDeck = async (
  userId: string,
  id: string,
  data: ItemChanges & { cards?: { front: string; back: string }[] }
) => {
  if (!(await getDeck(userId, id))) return false;
  await changeItem(userId, "flashcardDecks", id, data, {
    ...(data.cards && { flashcards: toCards(data.cards) }),
  });
  return true;
};

/** Cards as stored: each with an id. */
export const toCards = (cards: { front: string; back: string }[]): Flashcard[] =>
  cards.map(({ front, back }) => ({ id: crypto.randomUUID(), front, back }));

// --- Quizzes ---

export const listQuizzes = (userId: string) => listOf<Quiz>(userId, "quizzes");

export const getQuiz = (userId: string, id: string) =>
  getOf<Quiz>(userId, "quizzes", id);

/**
 * A question in its stored shape. Whatever was sent is validated and rebuilt
 * with only the fields its type uses (see parseQuestion). Throws with the
 * reason when a question isn't valid.
 */
export const toQuestion = (data: unknown, id?: string): Question => {
  const parsed = parseQuestion(data);
  if (!parsed.question) throw new Error(parsed.error);
  return {
    id: id && UUID.test(id) ? id : crypto.randomUUID(),
    ...parsed.question,
  };
};

export const createQuizFor = async (userId: string, data: QuizCreateData) => {
  const questions = (data.questions ?? [])
    .slice(0, LIMITS.maxQuestions)
    .map((question) => toQuestion(question, question.id));

  const ref = await collection(userId, "quizzes").add({
    title: data.title,
    parentFolderId: data.parentFolderId || null,
    userId,
    createdAt: new Date(),
    questions,
    version: 0,
    ...(typeof data.sourceDocumentId === "string" &&
      ITEM_ID.test(data.sourceDocumentId) && {
        sourceDocumentId: data.sourceDocumentId,
      }),
  });
  return ref.id;
};

/**
 * Changes a quiz. `questions` (already in their stored shape, see
 * toQuestion) replaces all of its questions, which bumps `version` as every
 * change to the questions does. False if there is no such quiz.
 */
export const updateQuizFor = async (
  userId: string,
  id: string,
  data: ItemChanges & { questions?: Question[] }
) => {
  if (!(await getQuiz(userId, id))) return false;
  await changeItem(userId, "quizzes", id, data, {
    ...(data.questions && {
      questions: data.questions.slice(0, LIMITS.maxQuestions),
      version: FieldValue.increment(1),
    }),
  });
  return true;
};
