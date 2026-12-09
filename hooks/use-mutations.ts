"use client";

import {
  useMutation,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { collection, doc } from "firebase/firestore";
import { toast } from "sonner";
import { db } from "@/db/firebase/config";
import { createDocument, updateDocument } from "@/db/firebase/document";
import { deleteChat, renameChat } from "@/db/firebase/chat";
import { createFolder, renameFolder } from "@/db/firebase/folder";
import { setItemIcon } from "@/db/firebase/icon";
import { moveItem } from "@/db/firebase/move";
import {
  createFlashcard,
  deleteFlashcard,
  updateFlashcard,
  updateFlashcardDeck,
} from "@/db/firebase/flashcards";
import {
  createQuestion,
  deleteQuestion,
  updateQuestion,
  updateQuiz,
} from "@/db/firebase/quiz";
import {
  deleteForever,
  emptyTrash,
  restoreItem,
  trashItem,
} from "@/db/firebase/trash";
import {
  queryKeys,
  treeEntities,
  type ListEntity,
  type TreeEntity,
} from "@/lib/query-keys";
import { compareKeys, keyBetween, orderKey } from "@/lib/order";
import {
  Document,
  Flashcard,
  FlashcardDeck,
  Folder,
  Question,
  Quiz,
} from "@/models/types";
import { useCurrentUser } from "./use-current-user";
import { pendingWrites, type TrashedItem } from "./use-live-data";
import { useLeaveIfDeleting } from "./use-open-item";

// Optimistic mutations. Each one updates the TanStack Query cache first, so
// the UI changes instantly, then calls the server action. If the action
// fails, the cache is rolled back and a toast explains what happened. When it
// succeeds, the Firestore listeners deliver the saved data, which matches
// what's already on screen.

type CacheSnapshot = [QueryKey, unknown][];
type Item = { id?: string };

const listsOf = (entity: ListEntity, userId?: string) => [
  ...queryKeys[entity].root(userId),
  "list",
];

/** The current value of every cached query that a change might touch. */
const snapshot = (
  queryClient: QueryClient,
  entity: ListEntity,
  userId?: string,
  id?: string
): CacheSnapshot => [
  ...queryClient.getQueriesData({ queryKey: listsOf(entity, userId) }),
  ...queryClient.getQueriesData({ queryKey: queryKeys[entity].all(userId) }),
  ...queryClient.getQueriesData({
    queryKey: queryKeys[entity].detail(userId, id),
  }),
];

const restore = (queryClient: QueryClient, before?: CacheSnapshot) =>
  before?.forEach(([key, data]) => queryClient.setQueryData(key, data));

/** Applies `edit` to every cached list of this entity (lists by folder and "all"). */
const editLists = <T extends Item>(
  queryClient: QueryClient,
  entity: ListEntity,
  userId: string | undefined,
  edit: (list: T[], key: QueryKey) => T[]
) => {
  for (const prefix of [listsOf(entity, userId), queryKeys[entity].all(userId)]) {
    for (const [key, list] of queryClient.getQueriesData<T[]>({
      queryKey: prefix,
    })) {
      // Lists that haven't loaded yet stay unloaded.
      if (list) queryClient.setQueryData(key, edit(list, key));
    }
  }
};

/** Updates one item everywhere it's cached. */
export const patchItem = <T extends Item>(
  queryClient: QueryClient,
  entity: ListEntity,
  userId: string | undefined,
  id: string,
  patch: (item: T) => T
) => {
  const before = snapshot(queryClient, entity, userId, id);
  editLists<T>(queryClient, entity, userId, (list) =>
    list.map((item) => (item.id === id ? patch(item) : item))
  );
  queryClient.setQueryData<T | null>(
    queryKeys[entity].detail(userId, id),
    (item) => (item ? patch(item) : item)
  );
  return before;
};

/** Firestore-style id, generated locally (no network call). */
export const newId = () => doc(collection(db, "_")).id;

/** Rolls back the cache and tells the user what failed. */
export const rollback =
  (queryClient: QueryClient, message: string) =>
  (error: Error, _variables: unknown, before?: CacheSnapshot) => {
    console.error(message, error);
    restore(queryClient, before);
    toast.error(message);
  };

// --- Create ---

/** Add a new item to the lists it belongs in: its folder, and "all". */
const insertItem = <T extends Item & { parentFolderId?: string | null }>(
  queryClient: QueryClient,
  entity: ListEntity,
  userId: string | undefined,
  item: T
) => {
  const before = snapshot(queryClient, entity, userId, item.id);
  // Keys look like [entity, uid, "all"] or [entity, uid, "list", folderId].
  editLists<T>(queryClient, entity, userId, (list, key) =>
    key[2] === "all" || key[3] === (item.parentFolderId ?? null)
      ? [...list, item]
      : list
  );
  queryClient.setQueryData(queryKeys[entity].detail(userId, item.id), item);
  return before;
};

/**
 * Creates a note and opens it immediately: the page renders from the cache
 * while the server saves it in the background.
 */
export const useCreateDocument = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;
  const router = useRouter();

  const mutation = useMutation({
    mutationFn: (note: Document) =>
      createDocument({ id: note.id, parentFolderId: note.parentFolderId }),
    onMutate: (note) => {
      pendingWrites.creates.add(note.id!);
      return insertItem(queryClient, "documents", userId, note);
    },
    onError: (error, note, before) => {
      rollback(queryClient, "Couldn't create the note.")(error, note, before);
      queryClient.removeQueries({
        queryKey: queryKeys.documents.detail(userId, note.id),
      });
      if (window.location.pathname === `/documents/${note.id}`) {
        router.replace("/dashboard");
      }
    },
    onSettled: (_data, _error, note) => {
      pendingWrites.creates.delete(note.id!);
    },
  });

  return (parentFolderId?: string | null) => {
    if (!userId) return;
    const note: Document = {
      id: newId(),
      title: "Untitled",
      userId,
      parentFolderId: parentFolderId ?? null,
      markdown: "",
      createdAt: new Date(),
      lastOpenedAt: Date.now(),
    };
    mutation.mutate(note);
    router.push(`/documents/${note.id}`);
  };
};

/**
 * Creates a note with a title, in the background, and returns its id right
 * away. Used by the editor's "@" menu to link to a note that doesn't exist
 * yet without leaving the note being written.
 */
export const useCreateLinkedDocument = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  const mutation = useMutation({
    mutationFn: (note: Document) =>
      createDocument({
        id: note.id,
        title: note.title,
        parentFolderId: note.parentFolderId,
      }),
    onMutate: (note) => {
      pendingWrites.creates.add(note.id!);
      return insertItem(queryClient, "documents", userId, note);
    },
    onError: (error, note, before) => {
      rollback(queryClient, "Couldn't create the note.")(error, note, before);
      queryClient.removeQueries({
        queryKey: queryKeys.documents.detail(userId, note.id),
      });
    },
    onSettled: (_data, _error, note) => {
      pendingWrites.creates.delete(note.id!);
    },
  });

  return (title: string, parentFolderId?: string | null) => {
    if (!userId) return;
    const note: Document = {
      id: newId(),
      title,
      userId,
      parentFolderId: parentFolderId ?? null,
      markdown: "",
      createdAt: new Date(),
    };
    mutation.mutate(note);
    return note.id;
  };
};

export const useCreateFolder = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  const mutation = useMutation({
    mutationFn: (folder: Folder) =>
      createFolder({ id: folder.id, parentFolderId: folder.parentFolderId }),
    onMutate: (folder) => {
      pendingWrites.creates.add(folder.id!);
      return insertItem(queryClient, "folders", userId, folder);
    },
    onError: rollback(queryClient, "Couldn't create the folder."),
    onSettled: (_data, _error, folder) => {
      pendingWrites.creates.delete(folder.id!);
    },
  });

  return (parentFolderId?: string | null) => {
    if (!userId) return;
    mutation.mutate({
      id: newId(),
      title: "Untitled",
      userId,
      parentFolderId: parentFolderId ?? null,
      createdAt: new Date(),
    });
  };
};

// --- Trash ---

const labels: Record<ListEntity, string> = {
  documents: "note",
  folders: "folder",
  flashcardDecks: "flashcard deck",
  quizzes: "quiz",
  chats: "chat",
};

const entities = treeEntities;

/** An item as it is in the cache right now, wherever it's cached. */
const findCached = (
  queryClient: QueryClient,
  entity: ListEntity,
  userId: string | undefined,
  id: string
) =>
  snapshot(queryClient, entity, userId, id)
    .flatMap(([, data]) => (Array.isArray(data) ? data : [data]))
    .find((item): item is TrashedItem => item?.id === id);

/** Filters every cached trash list, returning what they held before. */
const editTrash = (
  queryClient: QueryClient,
  userId: string | undefined,
  keep: (item: TrashedItem) => boolean
): CacheSnapshot =>
  entities.map((entity) => {
    const key = queryKeys[entity].trash(userId);
    const list = queryClient.getQueryData<TrashedItem[]>(key);
    if (list) queryClient.setQueryData(key, list.filter(keep));
    return [key, list];
  });

/** The item itself, and what went to the trash with it if it's a folder. */
const isOrCameWith = (id: string) => (item: TrashedItem) =>
  item.id === id || item.trashedWith === id;

type TrashTarget = {
  entity: TreeEntity;
  item: TrashedItem;
  /** A write to wait for first: the move to the trash that is being undone. */
  after?: Promise<unknown>;
};

/** Puts an item back where it was; it reappears in the lists right away. */
export const useRestoreItem = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return useMutation({
    mutationFn: async ({ entity, item, after }: TrashTarget) => {
      await after?.catch(() => {});
      await restoreItem(entity, item.id!);
    },
    onMutate: ({ entity, item }) => {
      const id = item.id!;
      // Until the server has restored it, snapshots still say it's trashed.
      pendingWrites.deletes.delete(id);
      pendingWrites.creates.add(id);
      pendingWrites.untrashed.add(id);

      const parentInTrash = queryClient
        .getQueryData<TrashedItem[]>(queryKeys.folders.trash(userId))
        ?.some((folder) => folder.id === item.parentFolderId);
      const trashBefore = editTrash(
        queryClient,
        userId,
        (other) => !isOrCameWith(id)(other)
      );
      const before = insertItem(queryClient, entity, userId, {
        ...item,
        deletedAt: null,
        trashedWith: null,
        parentFolderId: parentInTrash ? null : item.parentFolderId,
      });
      return [...before, ...trashBefore];
    },
    onError: (error, target, before) =>
      rollback(
        queryClient,
        `Couldn't restore the ${labels[target.entity]}.`
      )(error, target, before),
    onSettled: (_data, _error, { item }) => {
      pendingWrites.creates.delete(item.id!);
      pendingWrites.untrashed.delete(item.id!);
    },
  });
};

/**
 * Moves a note, folder, deck or quiz to the trash: it leaves every list right
 * away, and a toast offers to undo it. If the open page is the item, or is
 * inside the folder, goes back to the dashboard first. (The name predates
 * the trash. Only chats, which have no trash, are really deleted here.)
 */
export const useDeleteItem = (entity: ListEntity) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;
  const restore = useRestoreItem();
  const leaveIfDeleting = useLeaveIfDeleting();
  const isChat = entity === "chats";

  const mutation = useMutation({
    mutationFn: (id: string) =>
      entity === "chats" ? deleteChat(id) : trashItem(entity, id),
    onMutate: (id) => {
      leaveIfDeleting(entity, id);
      pendingWrites.deletes.add(id);
      const before = snapshot(queryClient, entity, userId, id);
      editLists<Item>(queryClient, entity, userId, (list) =>
        list.filter((item) => item.id !== id)
      );
      if (!isChat) {
        queryClient.setQueryData<TrashedItem | null>(
          queryKeys[entity].detail(userId, id),
          (item) => (item ? { ...item, deletedAt: new Date() } : item)
        );
      }
      return before;
    },
    onSuccess: () => {
      if (isChat) toast.success("Deleted the chat.");
    },
    onError: rollback(
      queryClient,
      isChat
        ? "Couldn't delete the chat."
        : `Couldn't move the ${labels[entity]} to the trash.`
    ),
    onSettled: (_data, _error, id) => {
      pendingWrites.deletes.delete(id);
    },
  });

  return {
    mutate: (id: string) => {
      if (entity === "chats") return mutation.mutate(id);

      const item = findCached(queryClient, entity, userId, id);
      const moved = mutation.mutateAsync(id);
      const toastId = toast("Moved to trash", {
        action: item && {
          label: "Undo",
          // Undo waits for the move to finish, so the two can't cross.
          onClick: () => restore.mutate({ entity, item, after: moved }),
        },
      });
      moved.catch(() => toast.dismiss(toastId));
    },
  };
};

/** Permanently deletes one item from the trash (a folder with its contents). */
export const useDeleteForever = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return useMutation({
    mutationFn: ({ entity, item }: TrashTarget) =>
      deleteForever(entity, item.id!),
    onMutate: ({ item }) => {
      pendingWrites.untrashed.add(item.id!);
      return editTrash(
        queryClient,
        userId,
        (other) => !isOrCameWith(item.id!)(other)
      );
    },
    onError: (error, target, before) =>
      rollback(
        queryClient,
        `Couldn't delete the ${labels[target.entity]}.`
      )(error, target, before),
    onSettled: (_data, _error, { item }) => {
      pendingWrites.untrashed.delete(item.id!);
    },
  });
};

/** Permanently deletes everything in the trash. */
export const useEmptyTrash = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return useMutation({
    mutationFn: () => emptyTrash(),
    onMutate: () => {
      const before = editTrash(queryClient, userId, () => false);
      const ids = before.flatMap(([, list]) =>
        ((list as TrashedItem[] | undefined) ?? []).map((item) => item.id!)
      );
      ids.forEach((id) => pendingWrites.untrashed.add(id));
      return { before, ids };
    },
    onSuccess: () => {
      toast.success("Trash emptied.");
    },
    onError: (error, variables, context) =>
      rollback(queryClient, "Couldn't empty the trash.")(
        error,
        variables,
        context?.before
      ),
    onSettled: (_data, _error, _variables, context) => {
      context?.ids.forEach((id) => pendingWrites.untrashed.delete(id));
    },
  });
};

// --- Rename ---

const renameActions: Record<
  ListEntity,
  (id: string, title: string) => Promise<void>
> = {
  documents: (id, title) => updateDocument(id, { title }),
  folders: renameFolder,
  flashcardDecks: (id, title) => updateFlashcardDeck(id, { title }),
  quizzes: (id, title) => updateQuiz(id, { title }),
  chats: renameChat,
};

/** Renames an item; the sidebar, search and page title update at once. */
export const useRenameItem = (entity: ListEntity) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      renameActions[entity](id, title),
    onMutate: ({ id, title }) =>
      patchItem<Item & { title: string }>(
        queryClient,
        entity,
        userId,
        id,
        // (A chat renamed before its AI title arrived no longer waits for it.)
        (item) => ({
          ...item,
          title,
          ...(entity === "chats" && { titlePending: false }),
        })
      ),
    onError: rollback(queryClient, `Couldn't rename the ${labels[entity]}.`),
  });
};

// --- Move (sidebar drag and drop, "Move to...") ---

type Move = {
  entity: TreeEntity;
  id: string;
  /** The folder it goes to; null for the top level. */
  parentFolderId: string | null;
  /** Its position there (see lib/order.ts). */
  order: string;
};

/**
 * Moves an item to another folder and/or position. The sidebar shows it in
 * its new place right away, and puts it back if the server refuses.
 */
export const useMoveItem = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  const mutation = useMutation({
    mutationFn: ({ entity, id, parentFolderId, order }: Move) =>
      moveItem(entity, id, parentFolderId, order),
    onMutate: ({ entity, id, ...place }) => {
      const before = snapshot(queryClient, entity, userId, id);
      const item = findCached(queryClient, entity, userId, id);
      // Until the server has saved it, snapshots still have the old place.
      pendingWrites.moves.set(id, place);
      if (item) {
        const moved = { ...item, ...place };
        editLists<Item>(queryClient, entity, userId, (list, key) => {
          if (key[2] === "all") {
            return list.map((other) => (other.id === id ? moved : other));
          }
          const others = list.filter((other) => other.id !== id);
          return key[3] === place.parentFolderId ? [...others, moved] : others;
        });
        queryClient.setQueryData(queryKeys[entity].detail(userId, id), moved);
      }
      return { before, place };
    },
    onError: (error, move, context) =>
      rollback(queryClient, `Couldn't move the ${labels[move.entity]}.`)(
        error,
        move,
        context?.before
      ),
    onSettled: (_data, _error, { id }, context) => {
      // (Unless it has been moved again since.)
      if (pendingWrites.moves.get(id) === context?.place) {
        pendingWrites.moves.delete(id);
      }
    },
  });

  return {
    /** Moves an item to an exact position. */
    move: (move: Move) => mutation.mutate(move),
    /** Moves an item to the end of a folder (null = the top level). */
    moveToEnd: (
      entity: TreeEntity,
      id: string,
      parentFolderId: string | null
    ) => {
      const last = entities
        .flatMap((kind) =>
          (
            queryClient.getQueryData<{ id?: string; order?: string }[]>(
              queryKeys[kind].list(userId, parentFolderId)
            ) ?? []
          )
            .filter((item) => item.id !== id)
            .map((item) => orderKey(kind, item))
        )
        .sort(compareKeys)
        .at(-1);
      mutation.mutate({ entity, id, parentFolderId, order: keyBetween(last) });
    },
  };
};

// --- Icon ---

/** Sets or removes (null) an item's emoji icon everywhere it's shown. */
export const useSetIcon = (entity: ListEntity) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  return useMutation({
    mutationFn: ({ id, icon }: { id: string; icon: string | null }) =>
      setItemIcon(entity, id, icon),
    // One at a time, so quick changes ("Random") are saved in order.
    scope: { id: `icon-${entity}` },
    onMutate: ({ id, icon }) =>
      patchItem<Item & { icon?: string | null }>(
        queryClient,
        entity,
        userId,
        id,
        (item) => ({ ...item, icon })
      ),
    onError: rollback(queryClient, `Couldn't change the ${labels[entity]}'s icon.`),
  });
};

// --- Flashcards in a deck ---

export const useFlashcardMutations = (deckId: string) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  const editCards = (edit: (cards: Flashcard[]) => Flashcard[]) =>
    patchItem<FlashcardDeck>(
      queryClient,
      "flashcardDecks",
      userId,
      deckId,
      (deck) => ({ ...deck, flashcards: edit(deck.flashcards ?? []) })
    );

  const add = useMutation({
    mutationFn: (card: Flashcard) => createFlashcard(deckId, card),
    onMutate: (card) => editCards((cards) => [...cards, card]),
    onError: rollback(queryClient, "Couldn't add the flashcard."),
  });

  const update = useMutation({
    mutationFn: (card: Flashcard) =>
      updateFlashcard(deckId, card.id, { front: card.front, back: card.back }),
    onMutate: (card) =>
      editCards((cards) => cards.map((c) => (c.id === card.id ? card : c))),
    onError: rollback(queryClient, "Couldn't save the flashcard."),
  });

  const remove = useMutation({
    mutationFn: (cardId: string) => deleteFlashcard(deckId, cardId),
    onMutate: (cardId) =>
      editCards((cards) => cards.filter((c) => c.id !== cardId)),
    onError: rollback(queryClient, "Couldn't delete the flashcard."),
  });

  return {
    add: (card: Omit<Flashcard, "id">) =>
      add.mutate({ ...card, id: crypto.randomUUID() }),
    update: update.mutate,
    remove: remove.mutate,
  };
};

// --- Questions in a quiz ---

export const useQuestionMutations = (quizId: string) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  const editQuestions = (edit: (questions: Question[]) => Question[]) =>
    patchItem<Quiz>(queryClient, "quizzes", userId, quizId, (quiz) => ({
      ...quiz,
      questions: edit(quiz.questions ?? []),
    }));

  const add = useMutation({
    mutationFn: (question: Question) => createQuestion(quizId, question),
    onMutate: (question) => editQuestions((qs) => [...qs, question]),
    onError: rollback(queryClient, "Couldn't add the question."),
  });

  const update = useMutation({
    mutationFn: ({ id, ...data }: Question) =>
      updateQuestion(quizId, id, data),
    onMutate: (question) =>
      editQuestions((qs) =>
        qs.map((q) => (q.id === question.id ? question : q))
      ),
    onError: rollback(queryClient, "Couldn't save the question."),
  });

  const remove = useMutation({
    mutationFn: (questionId: string) => deleteQuestion(quizId, questionId),
    onMutate: (questionId) =>
      editQuestions((qs) => qs.filter((q) => q.id !== questionId)),
    onError: rollback(queryClient, "Couldn't delete the question."),
  });

  return {
    add: (question: Omit<Question, "id">) =>
      add.mutate({ ...question, id: crypto.randomUUID() }),
    update: update.mutate,
    remove: remove.mutate,
  };
};
