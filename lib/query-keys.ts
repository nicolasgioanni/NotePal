/**
 * TanStack Query keys for everything the app reads from Firestore. Every key
 * starts with [entity, userId], so one user's data can never be served to
 * another, and a prefix like queryKeys.documents.root(uid) matches every
 * list and detail query for that entity (used by optimistic updates).
 */
const entity = <Name extends string>(name: Name) => ({
  root: (userId?: string) => [name, userId] as const,
  /** Items directly inside a folder (null = top level), as in the sidebar. */
  list: (userId?: string, parentFolderId?: string | null) =>
    [name, userId, "list", parentFolderId ?? null] as const,
  /** Every item, regardless of folder (dashboard, search). */
  all: (userId?: string) => [name, userId, "all"] as const,
  detail: (userId?: string, id?: string) =>
    [name, userId, "detail", id] as const,
  /** Items in the trash, including those trashed inside a folder. */
  trash: (userId?: string) => [name, userId, "trash"] as const,
});

export const queryKeys = {
  documents: entity("documents"),
  folders: entity("folders"),
  flashcardDecks: entity("flashcardDecks"),
  quizzes: entity("quizzes"),
  /** Workspace AI chats (only the "all" and detail keys are used). */
  chats: entity("chats"),
  chatMessages: (userId?: string, chatId?: string) =>
    ["chatMessages", userId, chatId] as const,
  practiceQuiz: (userId?: string, quizId?: string) =>
    ["practiceQuiz", userId, quizId] as const,
  quizResults: (userId?: string, quizId?: string) =>
    ["quizResults", userId, quizId] as const,
  /** Every finished attempt at every quiz (study stats). */
  allQuizResults: (userId?: string) => ["allQuizResults", userId] as const,
  /** Flashcard study per day (users/{uid}/activity). */
  studyActivity: (userId?: string) => ["studyActivity", userId] as const,
  /** The user's own slash-command skills (users/{uid}/skills). */
  skills: (userId?: string) => ["skills", userId] as const,
  /** The user's preferences (the `settings` field of users/{uid}). */
  settings: (userId?: string) => ["settings", userId] as const,
  /** AI usage (the `usage` field of users/{uid}). */
  usage: (userId?: string) => ["usage", userId] as const,
  /** Checklist progress (the `gettingStarted` field of users/{uid}). */
  gettingStarted: (userId?: string) => ["gettingStarted", userId] as const,
};

/** Firestore collection under users/{uid} for each list entity. */
export const collectionNames = {
  documents: "documents",
  folders: "folders",
  flashcardDecks: "flashcard-decks",
  quizzes: "quizzes",
  chats: "chats",
} as const;

export type ListEntity = keyof typeof collectionNames;

/** The kinds of item in the page tree: what can be moved and put in the trash. */
export const treeEntities = [
  "documents",
  "folders",
  "flashcardDecks",
  "quizzes",
] as const satisfies readonly ListEntity[];

export type TreeEntity = (typeof treeEntities)[number];

/** What can be published to the web (/p/{slug}), and the entity each one is. */
export const publishableEntities = {
  note: "documents",
  deck: "flashcardDecks",
  quiz: "quizzes",
} as const satisfies Record<string, TreeEntity>;

export type PublishableType = keyof typeof publishableEntities;
