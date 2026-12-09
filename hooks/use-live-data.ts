"use client";

import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  where,
  type DocumentData,
  type Query,
  type QuerySnapshot,
} from "firebase/firestore";
import type { QueryClient } from "@tanstack/react-query";
import { db } from "@/db/firebase/config";
import { useLiveQuery } from "@/lib/live-query";
import {
  collectionNames,
  queryKeys,
  type ListEntity,
  type TreeEntity,
} from "@/lib/query-keys";
import {
  Chat,
  ChatMessage,
  Document,
  FlashcardDeck,
  Folder,
  PracticeQuiz,
  PracticeQuizResult,
  Quiz,
  StudyActivity,
} from "@/models/types";
import { NOT_AUTHENTICATED, useCurrentUser } from "./use-current-user";
import { useFirebaseReady } from "./use-firebase-ready";

// Realtime data hooks. Each one keeps a Firestore listener open while it's
// mounted and serves its data from the TanStack Query cache (see
// lib/live-query.ts). They return the same shape the old per-hook useState
// versions did, so components didn't have to change.

const withIds = <T>(snapshot: QuerySnapshot<DocumentData>) =>
  snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));

/** The signed-in user, and whether Firestore reads for them may start. */
const useLiveUser = () => {
  const userId = useCurrentUser()?.id;
  const ready = useFirebaseReady(userId);
  return { userId, ready };
};

const notSignedIn = { isLoading: false, error: NOT_AUTHENTICATED };

const onListenError = (what: string) => (error: Error) =>
  console.error(`Error listening to ${what}:`, error);

/**
 * Ids of items created or deleted optimistically whose server write hasn't
 * finished yet (see hooks/use-mutations.ts). Until it does, a snapshot from
 * Firestore doesn't know about the change, so the listeners below keep the
 * optimistic state instead of briefly undoing it.
 */
export const pendingWrites = {
  creates: new Set<string>(),
  deletes: new Set<string>(),
  /** Leaving the trash: being restored or deleted for good. */
  untrashed: new Set<string>(),
  /** Being moved: where each item is going, until the server has saved it. */
  moves: new Map<string, { parentFolderId: string | null; order: string }>(),
};

/**
 * A live list of documents/folders/decks/quizzes. Every item it receives is
 * also written to that item's detail query, so opening something from the
 * sidebar or dashboard shows it instantly instead of waiting for a read.
 */
const useLiveList = <
  T extends {
    id?: string;
    deletedAt?: unknown;
    parentFolderId?: string | null;
  },
>(
  entity: ListEntity,
  keyFor: (userId?: string) => readonly unknown[],
  buildQuery: (userId: string) => Query
) => {
  const { userId, ready } = useLiveUser();

  const items = useLiveQuery<T[]>(
    keyFor(userId),
    (set, queryClient: QueryClient) =>
      onSnapshot(
        buildQuery(userId!),
        (snapshot) => {
          const key = keyFor(userId);
          const saved = withIds<T>(snapshot)
            .filter((item) => !pendingWrites.deletes.has(item.id!))
            // An item being moved is already where it's going.
            .map((item) => ({ ...item, ...pendingWrites.moves.get(item.id!) }));
          saved.forEach((item) =>
            queryClient.setQueryData(
              queryKeys[entity].detail(userId, item.id),
              item
            )
          );
          // Items in the trash are in no list but the trash itself (they
          // can still be opened by URL, which reads the detail query).
          const list = saved.filter(
            (item) =>
              !item.deletedAt &&
              // ...so it has left the folder this snapshot still has it in.
              !(
                key[2] === "list" &&
                pendingWrites.moves.has(item.id!) &&
                (item.parentFolderId ?? null) !== key[3]
              )
          );
          // Keep optimistically created (or restored, or moved in) items
          // the server hasn't saved yet.
          const unsaved = (queryClient.getQueryData<T[]>(key) ?? []).filter(
            (item) =>
              (pendingWrites.creates.has(item.id!) ||
                pendingWrites.moves.has(item.id!)) &&
              !list.some((saved) => saved.id === item.id)
          );
          set([...list, ...unsaved]);
        },
        (error) => {
          onListenError(entity)(error);
          set([]);
        }
      ),
    ready
  );

  if (!userId) return { items: [] as T[], ...notSignedIn };
  return { items: items ?? [], isLoading: items === undefined, error: undefined };
};

const userCollection = (userId: string, entity: ListEntity) =>
  collection(db, "users", userId, collectionNames[entity]);

const inFolder =
  (entity: ListEntity, parentFolderId?: string | null) => (userId: string) =>
    query(
      userCollection(userId, entity),
      where("parentFolderId", "==", parentFolderId || null)
    );

const everything = (entity: ListEntity) => (userId: string) =>
  query(userCollection(userId, entity));

/**
 * One live document. The value is null once we know it doesn't exist (or
 * can't be read), and undefined while we don't know yet.
 */
const useLiveItem = <T>(entity: ListEntity, id: string) => {
  const { userId, ready } = useLiveUser();

  const item = useLiveQuery<T | null>(
    queryKeys[entity].detail(userId, id),
    (set) =>
      onSnapshot(
        doc(db, "users", userId!, collectionNames[entity], id),
        (snapshot) => {
          if (snapshot.exists()) {
            set({ id: snapshot.id, ...snapshot.data() } as T);
          } else if (!pendingWrites.creates.has(id)) {
            // (A note created a moment ago may not be saved yet.)
            set(null);
          }
        },
        (error) => {
          onListenError(`${entity}/${id}`)(error);
          set(null);
        }
      ),
    ready && !!id
  );

  if (!userId) return { item: undefined, ...notSignedIn };
  return {
    item: item ?? undefined,
    isLoading: item === undefined,
    error: item === null ? new Error("Not found") : undefined,
  };
};

// --- Lists by folder (sidebar) ---

export const useDocuments = (parentFolderId?: string | null) => {
  const { items, ...rest } = useLiveList<Document>(
    "documents",
    (userId) => queryKeys.documents.list(userId, parentFolderId),
    inFolder("documents", parentFolderId)
  );
  return { documents: items, ...rest };
};

export const useFolders = (parentFolderId?: string | null) => {
  const { items, ...rest } = useLiveList<Folder>(
    "folders",
    (userId) => queryKeys.folders.list(userId, parentFolderId),
    inFolder("folders", parentFolderId)
  );
  return { folders: items, ...rest };
};

export const useFlashcardDecks = (parentFolderId?: string | null) => {
  const { items, ...rest } = useLiveList<FlashcardDeck>(
    "flashcardDecks",
    (userId) => queryKeys.flashcardDecks.list(userId, parentFolderId),
    inFolder("flashcardDecks", parentFolderId)
  );
  return { flashcardDecks: items, ...rest };
};

export const useQuizzes = (parentFolderId?: string | null) => {
  const { items, ...rest } = useLiveList<Quiz>(
    "quizzes",
    (userId) => queryKeys.quizzes.list(userId, parentFolderId),
    inFolder("quizzes", parentFolderId)
  );
  return { quizzes: items, ...rest };
};

// --- Everything (dashboard, search, "pick a note") ---

export const useAllDocuments = () => {
  const { items, ...rest } = useLiveList<Document>(
    "documents",
    queryKeys.documents.all,
    everything("documents")
  );
  return { documents: items, ...rest };
};

export const useAllFolders = () => {
  const { items, ...rest } = useLiveList<Folder>(
    "folders",
    queryKeys.folders.all,
    everything("folders")
  );
  return { folders: items, ...rest };
};

export const useAllFlashcardDecks = () => {
  const { items, ...rest } = useLiveList<FlashcardDeck>(
    "flashcardDecks",
    queryKeys.flashcardDecks.all,
    everything("flashcardDecks")
  );
  return { flashcardDecks: items, ...rest };
};

export const useAllQuizzes = () => {
  const { items, ...rest } = useLiveList<Quiz>(
    "quizzes",
    queryKeys.quizzes.all,
    everything("quizzes")
  );
  return { quizzes: items, ...rest };
};

// --- Trash ---

/** What the trash needs to know about an item of any kind. */
export type TrashedItem = {
  id?: string;
  title: string;
  parentFolderId?: string | null;
  deletedAt?: Date | null;
  trashedWith?: string | null;
};

const useTrashed = (entity: TreeEntity) => {
  const { userId, ready } = useLiveUser();

  return useLiveQuery<TrashedItem[]>(
    queryKeys[entity].trash(userId),
    (set) =>
      onSnapshot(
        // Matches only documents that have a deletedAt date.
        query(userCollection(userId!, entity), where("deletedAt", ">", new Date(0))),
        (snapshot) =>
          set(
            withIds<TrashedItem>(snapshot).filter(
              (item) => !pendingWrites.untrashed.has(item.id!)
            )
          ),
        (error) => {
          onListenError(`trashed ${entity}`)(error);
          set([]);
        }
      ),
    ready
  );
};

/** Everything in the trash, by kind. Lists are undefined until loaded. */
export const useTrash = (): Record<TreeEntity, TrashedItem[] | undefined> => ({
  folders: useTrashed("folders"),
  documents: useTrashed("documents"),
  flashcardDecks: useTrashed("flashcardDecks"),
  quizzes: useTrashed("quizzes"),
});

// --- Workspace AI chats ---

/** Every chat, for the sidebar history and search. */
export const useAllChats = () => {
  const { items, ...rest } = useLiveList<Chat>(
    "chats",
    queryKeys.chats.all,
    everything("chats")
  );
  return { chats: items, ...rest };
};

export const useChatById = (chatId: string) => {
  const { item, ...rest } = useLiveItem<Chat>("chats", chatId);
  return { chat: item, ...rest };
};

/** A chat's saved messages, oldest first. Undefined until they've loaded. */
export const useChatMessages = (chatId: string) => {
  const { userId, ready } = useLiveUser();

  return useLiveQuery<ChatMessage[]>(
    queryKeys.chatMessages(userId, chatId),
    (set) =>
      onSnapshot(
        query(
          collection(db, "users", userId!, "chats", chatId, "messages"),
          orderBy("createdAt")
        ),
        (snapshot) => set(withIds<ChatMessage>(snapshot) as ChatMessage[]),
        (error) => {
          onListenError(`chat ${chatId}`)(error);
          set([]);
        }
      ),
    ready && !!chatId
  );
};

// --- Single items ---

export const useDocumentById = (documentId: string) => {
  const { item, ...rest } = useLiveItem<Document>("documents", documentId);
  return { document: item, ...rest };
};

export const useFlashcardDeckById = (deckId: string) => {
  const { item, ...rest } = useLiveItem<FlashcardDeck>("flashcardDecks", deckId);
  return { flashcardDeck: item, ...rest };
};

export const useQuizById = (quizId: string) => {
  const { item, ...rest } = useLiveItem<Quiz>("quizzes", quizId);
  return { quiz: item, ...rest };
};

/** The in-progress practice session for a quiz, if there is one. */
export const usePracticeQuizById = (quizId: string) => {
  const { userId, ready } = useLiveUser();

  const practiceQuiz = useLiveQuery<PracticeQuiz | null>(
    queryKeys.practiceQuiz(userId, quizId),
    (set) =>
      onSnapshot(
        query(
          collection(db, "users", userId!, "practice-quizzes"),
          where("quizId", "==", quizId)
        ),
        (snapshot) => set(withIds<PracticeQuiz>(snapshot)[0] ?? null),
        (error) => {
          onListenError(`practice quiz ${quizId}`)(error);
          set(null);
        }
      ),
    ready && !!quizId
  );

  if (!userId) return { practiceQuiz: undefined, ...notSignedIn };
  return {
    practiceQuiz: practiceQuiz ?? undefined,
    isLoading: practiceQuiz === undefined,
    error:
      practiceQuiz === null
        ? new Error("Practice quiz does not exist")
        : undefined,
  };
};

/** Every finished attempt at a quiz, newest first. */
export const useQuizResults = (quizId: string) => {
  const { userId, ready } = useLiveUser();

  const results = useLiveQuery<PracticeQuizResult[]>(
    queryKeys.quizResults(userId, quizId),
    (set) =>
      onSnapshot(
        query(
          collection(db, "users", userId!, "quiz-results"),
          where("quizId", "==", quizId)
        ),
        (snapshot) =>
          set(
            snapshot.docs
              .map((d) => {
                const data = d.data();
                return {
                  ...data,
                  id: d.id,
                  dateCreated: data.dateCreated.toDate(),
                  timeStarted: data.timeStarted?.toDate(),
                } as PracticeQuizResult;
              })
              .sort((a, b) => b.dateCreated.getTime() - a.dateCreated.getTime())
          ),
        (error) => {
          onListenError(`results of quiz ${quizId}`)(error);
          set([]);
        }
      ),
    ready && !!quizId
  );

  if (!userId) return { results: [] as PracticeQuizResult[], ...notSignedIn };
  return {
    results: results ?? [],
    isLoading: results === undefined,
    error: undefined,
  };
};

// --- Study stats ---

/** Every finished attempt at every quiz. Undefined until loaded. */
export const useAllQuizResults = () => {
  const { userId, ready } = useLiveUser();

  return useLiveQuery<PracticeQuizResult[]>(
    queryKeys.allQuizResults(userId),
    (set) =>
      onSnapshot(
        collection(db, "users", userId!, "quiz-results"),
        (snapshot) =>
          set(
            snapshot.docs.map((d) => {
              const data = d.data();
              return {
                ...data,
                id: d.id,
                dateCreated: data.dateCreated.toDate(),
                timeStarted: data.timeStarted?.toDate(),
              } as PracticeQuizResult;
            })
          ),
        (error) => {
          onListenError("quiz results")(error);
          set([]);
        }
      ),
    ready
  );
};

/** Flashcard study per day (see db/firebase/activity.ts). */
export const useStudyActivity = () => {
  const { userId, ready } = useLiveUser();

  return useLiveQuery<StudyActivity[]>(
    queryKeys.studyActivity(userId),
    (set) =>
      onSnapshot(
        collection(db, "users", userId!, "activity"),
        (snapshot) =>
          set(
            snapshot.docs.map((d) => ({
              id: d.id,
              cards: Number(d.data().cards) || 0,
            }))
          ),
        (error) => {
          onListenError("study activity")(error);
          set([]);
        }
      ),
    ready
  );
};
