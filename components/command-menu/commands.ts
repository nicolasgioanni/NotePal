import {
  ChartNoAxesColumn,
  Download,
  FolderPlus,
  HelpCircle,
  Home,
  Keyboard,
  Link2,
  LogOut,
  MessageCirclePlus,
  Mic,
  Monitor,
  Moon,
  Pencil,
  Play,
  Settings,
  SquarePen,
  SquareSlash,
  Star,
  StarOff,
  Sun,
  Trash,
  Trash2,
  Upload,
  WandSparkles,
  Waypoints,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { openSettings } from "@/components/settings/sections";
import { focusHomeComposer } from "@/hooks/use-composer-focus";
import { useImport } from "@/hooks/use-import";
import { useLecture } from "@/hooks/use-lecture";
import { requestStudy } from "@/hooks/use-study-request";
import {
  exportNoteMarkdown,
  exportNotePdf,
  exportNoteWord,
} from "@/lib/export/note";
import { signOutEverywhere } from "@/lib/sign-out";
import type { Command, CommandContext, CommandGroupId } from "./types";

// Every action in the ⌘K menu. To add one, add an entry here: it shows up in
// its group, is found by its label and keywords, and gets a global shortcut
// if it names one. Each `run` calls the same code as the button it mirrors.

const note = ({ open }: CommandContext) =>
  open?.entity === "documents" ? open.item : undefined;
const deck = ({ open }: CommandContext) =>
  open?.entity === "flashcardDecks" ? open.item : undefined;
const quiz = ({ open }: CommandContext) =>
  open?.entity === "quizzes" ? open.item : undefined;

const publicLink = (slug: string) => `${window.location.origin}/p/${slug}`;

const theme = (
  value: "light" | "dark" | "system",
  label: string,
  icon: Command["icon"],
  keywords: string[]
): Command => ({
  id: `theme-${value}`,
  group: "navigation",
  label,
  icon,
  keywords: ["theme", "toggle", "appearance", "mode", "color", ...keywords],
  hint: (context) => (context.theme === value ? "Current" : undefined),
  run: (context) => context.setTheme(value),
});

export const commands: Command[] = [
  // --- The open note ---
  {
    id: "note-flashcards",
    group: "context",
    label: "Make flashcards from this note",
    icon: Zap,
    keywords: ["create", "generate", "deck", "cards", "study"],
    when: (context) => !!note(context),
    run: (context) =>
      context.go(`/flashcards/create?note=${note(context)!.id}`),
  },
  {
    id: "note-quiz",
    group: "context",
    label: "Make a quiz from this note",
    icon: WandSparkles,
    keywords: ["create", "generate", "questions", "test", "practice"],
    when: (context) => !!note(context),
    run: (context) => context.go(`/quiz/create?note=${note(context)!.id}`),
  },
  {
    id: "note-ask",
    group: "context",
    label: "Ask NotePal about this note",
    icon: HelpCircle,
    keywords: ["ai", "chat", "question", "summarize", "explain"],
    when: (context) => !!note(context),
    input: {
      placeholder: "Ask a question about this note...",
      confirmLabel: (text) => `Ask about this note: ${text}`,
    },
    run: (context, text) => {
      const open = note(context)!;
      context.ask(text!, [
        { type: "document", id: open.id!, title: open.title },
      ]);
    },
  },

  // --- The open deck ---
  {
    id: "deck-study",
    group: "context",
    label: "Study",
    icon: Play,
    keywords: ["start", "studying", "flashcards", "cards", "review"],
    when: (context) => !!deck(context)?.flashcards.length,
    run: () => requestStudy(),
  },

  // --- The open quiz ---
  {
    id: "quiz-practice",
    group: "context",
    label: "Start practice",
    icon: Play,
    keywords: ["quiz", "resume", "take", "test", "questions"],
    when: (context) => !!quiz(context)?.questions.length,
    run: (context) => context.go(`/quiz/practice/${quiz(context)!.id}`),
  },

  // --- Any open note, deck or quiz ---
  {
    id: "rename",
    group: "context",
    label: "Rename",
    icon: Pencil,
    keywords: ["title", "name"],
    // A note's title is edited on the page itself.
    when: (context) => !!deck(context) || !!quiz(context),
    input: {
      placeholder: "New name...",
      initial: (context) => context.open?.item.title ?? "",
      confirmLabel: (text) => `Rename to "${text}"`,
    },
    run: (context, text) => context.renameOpenItem(text!),
  },
  {
    id: "favorite-add",
    group: "context",
    label: "Add to favorites",
    icon: Star,
    keywords: ["star", "favourite", "pin"],
    when: (context) => !!context.open && !context.favorited,
    run: (context) => context.toggleFavorite(),
  },
  {
    id: "favorite-remove",
    group: "context",
    label: "Remove from favorites",
    icon: StarOff,
    keywords: ["star", "unstar", "favourite", "unpin"],
    when: (context) => !!context.open && context.favorited,
    run: (context) => context.toggleFavorite(),
  },
  {
    id: "note-export-markdown",
    group: "context",
    label: "Export as Markdown",
    icon: Download,
    keywords: ["download", "save", "md"],
    hint: () => ".md",
    when: (context) => !!note(context),
    run: (context) => exportNoteMarkdown(note(context)!),
  },
  {
    id: "note-export-word",
    group: "context",
    label: "Export as Word",
    icon: Download,
    keywords: ["download", "save", "docx"],
    hint: () => ".docx",
    when: (context) => !!note(context),
    run: (context) => void exportNoteWord(note(context)!),
  },
  {
    id: "note-export-pdf",
    group: "context",
    label: "Export as PDF",
    icon: Download,
    keywords: ["download", "save", "print"],
    hint: () => "Save as PDF",
    when: (context) => !!note(context),
    run: (context) => void exportNotePdf(note(context)!),
  },
  {
    id: "copy-link",
    group: "context",
    label: "Copy public link",
    icon: Link2,
    keywords: ["share", "url", "published"],
    // Only a published item has a link that works for other people.
    when: (context) => !!context.open?.item.publishedSlug,
    run: (context) =>
      navigator.clipboard
        .writeText(publicLink(context.open!.item.publishedSlug!))
        .then(
          () => toast.success("Copied the link."),
          () => toast.error("Couldn't copy the link.")
        ),
  },
  {
    id: "trash",
    group: "context",
    label: "Move to trash",
    icon: Trash,
    keywords: ["delete", "remove", "bin"],
    destructive: true,
    when: (context) => !!context.open,
    // No confirmation, as elsewhere: the toast it shows has an Undo.
    run: (context) => context.trashOpenItem(),
  },

  // --- Create ---
  {
    id: "new-note",
    group: "create",
    label: "New note",
    icon: SquarePen,
    keywords: ["create", "add", "page", "document", "blank", "write"],
    shortcut: { key: "n", mod: true, alt: true },
    run: (context) => context.createNote(),
  },
  {
    id: "new-folder",
    group: "create",
    label: "New folder",
    icon: FolderPlus,
    keywords: ["create", "add", "organize"],
    run: (context) => context.createFolder(),
  },
  {
    id: "new-deck",
    group: "create",
    label: "New flashcard deck",
    icon: Zap,
    keywords: ["create", "add", "generate", "flashcards", "cards", "study"],
    run: (context) => context.go("/flashcards/create"),
  },
  {
    id: "new-quiz",
    group: "create",
    label: "New quiz",
    icon: WandSparkles,
    keywords: ["create", "add", "generate", "questions", "test", "practice"],
    run: (context) => context.go("/quiz/create"),
  },
  {
    id: "import",
    group: "create",
    label: "Import notes",
    icon: Upload,
    keywords: ["markdown", "word", "docx", "pdf", "upload", "file"],
    run: () => useImport.getState().onOpen(),
  },
  {
    id: "record-lecture",
    group: "create",
    label: "Record lecture",
    icon: Mic,
    keywords: ["audio", "upload", "transcribe", "microphone", "voice"],
    run: () => useLecture.getState().onOpen(),
  },

  // --- NotePal AI ---
  {
    id: "new-chat",
    group: "ai",
    label: "New chat",
    icon: MessageCirclePlus,
    keywords: ["create", "ask", "notepal", "ai", "assistant", "conversation"],
    run: (context) => {
      // A new chat starts in the message box on Home.
      context.go("/dashboard");
      focusHomeComposer();
    },
  },

  {
    id: "manage-skills",
    group: "ai",
    label: "Manage skills",
    icon: SquareSlash,
    keywords: ["slash", "commands", "prompts", "custom", "create", "edit"],
    run: () => openSettings("skills"),
  },

  // --- Navigation ---
  {
    id: "go-home",
    group: "navigation",
    label: "Go to Home",
    icon: Home,
    keywords: ["dashboard", "start", "open"],
    run: (context) => context.go("/dashboard"),
  },
  {
    id: "go-stats",
    group: "navigation",
    label: "Go to Study stats",
    icon: ChartNoAxesColumn,
    keywords: ["streak", "activity", "quiz scores", "progress", "open"],
    run: (context) => context.go("/stats"),
  },
  {
    id: "go-graph",
    group: "navigation",
    label: "Go to Graph",
    icon: Waypoints,
    keywords: ["links", "linked notes", "map", "open"],
    run: (context) => context.go("/graph"),
  },
  {
    id: "go-trash",
    group: "navigation",
    label: "Go to Trash",
    icon: Trash2,
    keywords: ["deleted", "bin", "restore", "open"],
    run: (context) => context.openTrash(),
  },
  {
    id: "settings",
    group: "navigation",
    label: "Open settings",
    icon: Settings,
    keywords: ["preferences", "account", "options"],
    run: () => openSettings(),
  },
  {
    id: "shortcuts",
    group: "navigation",
    label: "Keyboard shortcuts",
    icon: Keyboard,
    keywords: ["keys", "hotkeys", "help"],
    shortcut: { key: "/", mod: true },
    run: () => openSettings("shortcuts"),
  },
  theme("light", "Use light theme", Sun, ["day", "bright"]),
  theme("dark", "Use dark theme", Moon, ["night"]),
  theme("system", "Use system theme", Monitor, ["auto", "device", "default"]),
  {
    id: "log-out",
    group: "navigation",
    label: "Log out",
    icon: LogOut,
    keywords: ["sign out", "logout", "signout"],
    run: () => void signOutEverywhere(),
  },
];

/** The heading of the context group names what is open. */
const contextHeadings = {
  documents: "This note",
  flashcardDecks: "This deck",
  quizzes: "This quiz",
};

const headings: Record<Exclude<CommandGroupId, "context">, string> = {
  create: "Create",
  ai: "NotePal AI",
  navigation: "Navigation",
};

export const groupHeading = (group: CommandGroupId, context: CommandContext) =>
  group === "context"
    ? contextHeadings[context.open?.entity ?? "documents"]
    : headings[group];

/** The commands of a group that apply right now, in registry order. */
export const commandsIn = (group: CommandGroupId, context: CommandContext) =>
  commands.filter(
    (command) => command.group === group && (command.when?.(context) ?? true)
  );
