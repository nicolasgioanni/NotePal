import { z } from "zod";

// User preferences, stored in the `settings` field of users/{uid} and edited
// in the settings dialog. This file is shared by the browser (to show and
// apply them) and the server (to validate writes).
//
// The theme isn't here: next-themes keeps it in localStorage, so it applies
// before the first paint and can differ per device.

export const EDITOR_WIDTHS = ["normal", "full"] as const;
export const EDITOR_FONTS = ["default", "serif", "mono"] as const;
export const START_PAGES = ["home", "last"] as const;
/** How many flashcards or questions to generate; 0 lets the AI decide. */
export const GENERATE_COUNTS = [0, 5, 10, 15, 20] as const;
/** "auto" answers in the language of the note or question. */
export const AI_LANGUAGES = [
  "auto",
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Hindi",
  "Japanese",
  "Chinese",
] as const;
/**
 * What NotePal AI does when it changes something in the workspace (creates,
 * edits, moves, deletes...): "ask" shows the change as a proposal to accept
 * or reject, "auto" makes it at once.
 */
export const AI_EDIT_MODES = ["ask", "auto"] as const;
export type AiEditMode = (typeof AI_EDIT_MODES)[number];

export const settingsSchema = z.strictObject({
  editorWidth: z.enum(EDITOR_WIDTHS),
  editorFont: z.enum(EDITOR_FONTS),
  startPage: z.enum(START_PAGES),
  flashcardCount: z.union(GENERATE_COUNTS.map((n) => z.literal(n))),
  questionCount: z.union(GENERATE_COUNTS.map((n) => z.literal(n))),
  aiLanguage: z.enum(AI_LANGUAGES),
  /** OpenRouter id of the model NotePal AI uses; "" is the default model. */
  aiModel: z.string().max(130).regex(/^[A-Za-z0-9._:\/-]*$/),
  aiEditMode: z.enum(AI_EDIT_MODES),
});

export type UserSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: UserSettings = {
  editorWidth: "normal",
  editorFont: "default",
  startPage: "home",
  flashcardCount: 5,
  questionCount: 5,
  aiLanguage: "auto",
  aiModel: "",
  aiEditMode: "ask",
};

/**
 * The stored settings with defaults filled in. Users created before settings
 * existed have none, and a value that's no longer valid falls back to its
 * default instead of breaking the app.
 */
export const resolveSettings = (stored: unknown): UserSettings => {
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  if (stored && typeof stored === "object") {
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof UserSettings)[]) {
      const value = (stored as Record<string, unknown>)[key];
      if (settingsSchema.shape[key].safeParse(value).success) {
        settings[key] = value;
      }
    }
  }
  return settings as UserSettings;
};

/** What the user types to confirm deleting their account. */
export const DELETE_ACCOUNT_CONFIRMATION = "DELETE";

export const MAX_NAME_LENGTH = 60;
