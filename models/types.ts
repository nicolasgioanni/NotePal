
interface Document {
  id?: string;
  title: string;
  userId: string;
  parentFolderId: string | null;
  markdown: string;
  createdAt: Date;
  /** Set while the item is in the trash; missing or null otherwise. */
  deletedAt?: Date | null;
  /** The folder this item went to the trash with, if it was inside one. */
  trashedWith?: string | null;
  /** Position among its siblings in the sidebar (see lib/order.ts). */
  order?: string;
  /** Emoji shown instead of the default icon (see lib/icon.ts). */
  icon?: string | null;
  /** Set on every edit. Missing on notes that haven't changed since it was added. */
  updatedAt?: Date;
  /** Slug of the note's public page (/p/{slug}) while it's published. */
  publishedSlug?: string | null;
  /** When it was added to favorites (epoch ms). Missing or null: not a favorite. */
  favoritedAt?: number | null;
  /** When it was last opened (epoch ms). Missing: never opened. */
  lastOpenedAt?: number;
}

interface DocumentUpdateData {
  title?: string;
  markdown?: string;
  parentFolderId?: string | null;
}

interface DocumentCreateData {
  /** Optional client-generated id, so the UI can show the note right away. */
  id?: string;
  title?: string;
  markdown?: string;
  parentFolderId?: string | null;
}

interface Folder {
  id?: string;
  title: string;
  userId: string;
  parentFolderId?: string | null;
  createdAt: Date;
  /** Set while the item is in the trash; missing or null otherwise. */
  deletedAt?: Date | null;
  /** The folder this item went to the trash with, if it was inside one. */
  trashedWith?: string | null;
  /** Position among its siblings in the sidebar (see lib/order.ts). */
  order?: string;
  /** Emoji shown instead of the default icon (see lib/icon.ts). */
  icon?: string | null;
}

interface FolderUpdateData {
  title?: string;
  parentFolderId?: string | null;
}

interface FolderCreateData {
  /** Optional client-generated id, so the UI can show the folder right away. */
  id?: string;
  title?: string;
  parentFolderId?: string | null;
}

interface UserUpdateData {
  name?: string;
  photoURL?: string;
  emailVerified?: Date;
}

interface Flashcard {
  id: string;
  front: string;
  back: string;
}

interface FlashcardUpdateData {
  front?: string;
  back?: string;
}

interface FlashcardCreateData {
  id?: string;
  front: string;
  back: string;
}
interface FlashcardDeck {
  id?: string;
  parentFolderId?: string | null;
  title: string;
  userId: string;
  createdAt: Date;
  flashcards: Flashcard[];
  /** Slug of the deck's public page (/p/{slug}) while it's published. */
  publishedSlug?: string | null;
  /** Set while the item is in the trash; missing or null otherwise. */
  deletedAt?: Date | null;
  /** The folder this item went to the trash with, if it was inside one. */
  trashedWith?: string | null;
  /** Position among its siblings in the sidebar (see lib/order.ts). */
  order?: string;
  /** Emoji shown instead of the default icon (see lib/icon.ts). */
  icon?: string | null;
  /** When it was added to favorites (epoch ms). Missing or null: not a favorite. */
  favoritedAt?: number | null;
  /** When it was last opened (epoch ms). Missing: never opened. */
  lastOpenedAt?: number;
}

interface FlashcardDeckCreateData {
  title: string;
  flashcards: Flashcard[];
  parentFolderId?: string | null;
}

interface FlashcardDeckUpdateData {
  title?: string;
  flashcards?: Flashcard[];
  parentFolderId?: string | null;
}

interface Quiz {
  id?: string;
  parentFolderId?: string | null;
  title: string;
  userId: string;
  createdAt: Date;
  questions: Question[];
  version: number;
  /** Slug of the quiz's public page (/p/{slug}) while it's published. */
  publishedSlug?: string | null;
  /** The note the quiz was generated from, if any. */
  sourceDocumentId?: string | null;
  /** Set while the item is in the trash; missing or null otherwise. */
  deletedAt?: Date | null;
  /** The folder this item went to the trash with, if it was inside one. */
  trashedWith?: string | null;
  /** Position among its siblings in the sidebar (see lib/order.ts). */
  order?: string;
  /** Emoji shown instead of the default icon (see lib/icon.ts). */
  icon?: string | null;
  /** When it was added to favorites (epoch ms). Missing or null: not a favorite. */
  favoritedAt?: number | null;
  /** When it was last opened (epoch ms). Missing: never opened. */
  lastOpenedAt?: number;
}

interface QuizCreateData {
  title: string;
  questions: Question[];
  parentFolderId?: string | null;
  sourceDocumentId?: string | null;
}

interface QuizUpdateData {
  title?: string;
  questions?: Question[];
  parentFolderId?: string | null;
}

/** A missing `type` on a stored question means "multiple_choice". */
type QuestionType =
  | "multiple_choice"
  | "true_false"
  | "multiple_select"
  | "fill_blank"
  | "short_answer";

interface Question {
  id: string;
  /** Missing on quizzes made before question types existed. */
  type?: QuestionType;
  question: string;
  /**
   * The correct answer: the right option (multiple choice), "True"/"False",
   * the main accepted answer (fill in the blank) or the model answer (short
   * answer). For multiple select it is the correct options joined for display.
   */
  answer: string;
  /** Wrong options (multiple choice, true/false, multiple select). */
  false_answers: string[];
  /** Multiple select: every correct option. */
  answers?: string[];
  /** Fill in the blank: other answers that also count. */
  accepted_answers?: string[];
  /** Shown after the question is answered. */
  explanation?: string;
  /** Order the options are shown in; set on a practice session's copy. */
  options?: string[];
}

type QuestionCreateData = Omit<Question, "id" | "options"> & { id?: string };

type QuestionUpdateData = Partial<Omit<Question, "id" | "options">>;

type AnswerGrade = "correct" | "partial" | "incorrect";

interface UserAnswer {
  questionId: string;
  /** What the user answered, as text (multiple select: joined with ", "). */
  answer: string;
  /** Multiple select: the options the user picked. */
  answers?: string[];
  correct: boolean;
  /** Missing on old results: derive it from `correct`. */
  grade?: AnswerGrade;
  /** One sentence from the AI grader (short answer). */
  feedback?: string;
}

/** How a practice session was started. */
interface PracticeSettings {
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  /** How many questions to ask; null = all of them. */
  count: number | null;
  /** Only the questions missed in the latest (or the given) result. */
  onlyMissed: boolean;
  /** With `onlyMissed`: the result to take the missed questions from. */
  resultId?: string;
}

interface PracticeQuiz {
  id?: string;
  quizId: string;
  userId: string;
  currentQuestionIndex: number;
  questions: Question[];
  userAnswers: UserAnswer[];
  timeStarted: Date;
  settings?: PracticeSettings;
}

interface PracticeQuizUpdateData {
  currentQuestionIndex?: number;
}

interface PracticeQuizResult {
  id?: string;
  quizId: string;
  userId: string;
  /** The questions as they were asked (a snapshot, in order). */
  questions: Question[];
  /** One entry per answered question: the answer, its grade and feedback. */
  userAnswers: UserAnswer[];
  dateCreated: Date;
  timeStarted?: Date;
  settings?: PracticeSettings;
}

/**
 * Flashcard study on one day, stored at users/{uid}/activity/{YYYY-MM-DD}
 * (the day in the user's own time zone).
 */
interface StudyActivity {
  /** The day, "YYYY-MM-DD". */
  id: string;
  /** Cards gone through in study mode that day. */
  cards: number;
}

/** A workspace AI conversation, stored at users/{uid}/chats/{chatId}. */
interface Chat {
  id?: string;
  title: string;
  /** True while a new chat waits for its AI-written title. */
  titlePending?: boolean;
  /** The note it was started beside, for a chat from a note's side panel. */
  noteId?: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

type ChatSourceType = "document" | "flashcards" | "quiz";

/** A note, flashcard deck or quiz that a chat message refers to. */
interface ChatSource {
  type: ChatSourceType;
  id: string;
  title: string;
}

/** One message, stored at users/{uid}/chats/{chatId}/messages/{id}. */
interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
  /** Notes the user attached to their message. */
  attachments?: ChatSource[];
  /** The slash command the user's message was sent with (see lib/skills.ts). */
  skill?: { id: string; name: string };
  /** What the assistant read to write its answer. */
  sources?: ChatSource[];
  /** Changes to the text of notes the assistant proposed or made. */
  edits?: NoteEdit[];
  /** The other changes it proposed or made: creating, moving, deleting... */
  actions?: ChatAction[];
}

/**
 * A change to a note made by the workspace chat. In the "ask" mode it is a
 * proposal: nothing is written to the note until the user accepts it (see
 * resolveNoteEdit). In the "auto" mode it was applied when it was made.
 */
interface NoteEdit {
  id: string;
  noteId: string;
  /** The note's title when the edit was proposed. */
  title: string;
  /** One sentence from the model about what the edit changes. */
  summary: string;
  /** Each changed place, as whole lines of the note before and after. */
  hunks: NoteEditHunk[];
  status: "pending" | "accepted" | "rejected";
  /** Applied without asking, because the user's edit mode was "auto". */
  auto?: boolean;
}

interface NoteEditHunk {
  before: string;
  after: string;
}

/**
 * A change to the workspace made by the workspace chat with one of its
 * tools other than edit_note: creating a note, deck, quiz or folder, adding
 * to a note, moving, renaming, favoriting, setting an icon or deleting. In
 * the "ask" mode it is a proposal: the tool runs when the user accepts it
 * (see resolveChatAction). In the "auto" mode it ran when it was called.
 */
interface ChatAction {
  id: string;
  /** The tool's name, e.g. "create_note". */
  tool: string;
  /** The arguments the model called it with, as JSON. */
  input: string;
  /** One sentence saying what it does, e.g. "Create the note “Mitosis”". */
  summary: string;
  status: "pending" | "accepted" | "rejected";
  /** Done without asking, because the user's edit mode was "auto". */
  auto?: boolean;
  /** The id of the item it created, once it has run. */
  resultId?: string;
}

export type {
  Chat,
  ChatMessage,
  ChatSource,
  ChatSourceType,
  NoteEdit,
  NoteEditHunk,
  ChatAction,
  Document,
  DocumentUpdateData,
  DocumentCreateData,
  Folder,
  FolderUpdateData,
  FolderCreateData,
  UserUpdateData,
  FlashcardDeck,
  FlashcardDeckCreateData,
  FlashcardDeckUpdateData,
  Flashcard,
  FlashcardUpdateData,
  FlashcardCreateData,
  Quiz,
  QuizCreateData,
  QuizUpdateData,
  Question,
  QuestionType,
  AnswerGrade,
  PracticeSettings,
  QuestionUpdateData,
  QuestionCreateData,
  PracticeQuiz,
  PracticeQuizUpdateData,
  PracticeQuizResult,
  UserAnswer,
  StudyActivity,
};
