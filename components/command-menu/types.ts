import type { LucideIcon } from "lucide-react";
import type {
  ChatSource,
  Document,
  FlashcardDeck,
  Quiz,
} from "@/models/types";

/** The note, deck or quiz on screen, when it isn't in the trash. */
export type OpenItem =
  | { entity: "documents"; item: Document }
  | { entity: "flashcardDecks"; item: FlashcardDeck }
  | { entity: "quizzes"; item: Quiz };

/**
 * What a command can read and do. Built once per render by
 * useCommandContext, from the hooks the rest of the app already uses.
 */
export interface CommandContext {
  open?: OpenItem;
  /** Whether the open item is a favorite. */
  favorited: boolean;
  /** "light", "dark" or "system". */
  theme?: string;
  go: (path: string) => void;
  createNote: () => void;
  createFolder: () => void;
  /** Starts a NotePal AI chat with this message and opens it. */
  ask: (content: string, attachments?: ChatSource[]) => void;
  toggleFavorite: () => void;
  renameOpenItem: (title: string) => void;
  trashOpenItem: () => void;
  setTheme: (theme: string) => void;
  openTrash: () => void;
}

export type CommandGroupId = "context" | "create" | "ai" | "navigation";

/** A key combination. `mod` is ⌘ on a Mac and Ctrl elsewhere. */
export interface Shortcut {
  /** A letter, or a character such as "/". */
  key: string;
  mod?: boolean;
  alt?: boolean;
  shift?: boolean;
}

export interface Command {
  id: string;
  group: CommandGroupId;
  label: string;
  icon: LucideIcon;
  /** Other words that should find it. */
  keywords?: string[];
  /** Works anywhere in the app, and is shown next to the command. */
  shortcut?: Shortcut;
  /** Small grey text on the right, e.g. a file extension. */
  hint?: (context: CommandContext) => string | undefined;
  /** Left out of the menu when this returns false. */
  when?: (context: CommandContext) => boolean;
  /** Drawn in the destructive color. */
  destructive?: boolean;
  /**
   * Asks for a line of text in the menu before running (a new name, a
   * question). `run` then gets that text.
   */
  input?: {
    placeholder: string;
    initial?: (context: CommandContext) => string;
    /** The row that confirms it, e.g. `Rename to "Biology"`. */
    confirmLabel: (text: string) => string;
  };
  run: (context: CommandContext, text?: string) => void;
}
