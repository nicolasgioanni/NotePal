import { z } from "zod";

// The first-run "Getting started" checklist. Progress is stored in the
// `gettingStarted` field of users/{uid}: which items are done and whether the
// user has hidden the list. This file is shared by the browser (to show it)
// and the server (to validate writes).
//
// Not to be confused with /onboarding, which only asks new users their name.

export const GETTING_STARTED_ITEMS = [
  { id: "ask-home", label: "Ask a question on Home" },
  { id: "slash-menu", label: "Type / in a note to add a block" },
  { id: "ask-ai", label: "Select text in a note and click Ask AI" },
  { id: "link-note", label: "Type @ in a note to link another one" },
  { id: "study-deck", label: "Study a flashcard deck to the end" },
  { id: "take-quiz", label: "Take a quiz and see your score" },
  { id: "search", label: "Open search with ⌘K or Ctrl+K" },
  { id: "publish", label: "Publish a note from Share" },
] as const;

export type GettingStartedItemId = (typeof GETTING_STARTED_ITEMS)[number]["id"];

const ITEM_IDS = GETTING_STARTED_ITEMS.map((item) => item.id);

export type GettingStartedState = {
  completed: GettingStartedItemId[];
  /** Hidden by the user, or put away after everything was done. */
  dismissed: boolean;
};

/** What new accounts start with. Having this at all is what shows the list. */
export const NEW_GETTING_STARTED: GettingStartedState = {
  completed: [],
  dismissed: false,
};

/** One change: tick or untick an item, and/or hide or show the list. */
export const gettingStartedChangeSchema = z.strictObject({
  item: z.enum(ITEM_IDS).optional(),
  done: z.boolean().optional(),
  dismissed: z.boolean().optional(),
});

export type GettingStartedChange = z.infer<typeof gettingStartedChangeSchema>;

/**
 * The stored progress, or null when there is none: accounts made before the
 * checklist existed have no `gettingStarted` field and aren't shown it
 * unless they turn it on in Settings. Unknown item ids are dropped.
 */
export const resolveGettingStarted = (
  stored: unknown
): GettingStartedState | null => {
  if (!stored || typeof stored !== "object") return null;
  const { completed, dismissed } = stored as Record<string, unknown>;
  return {
    completed: ITEM_IDS.filter(
      (id) => Array.isArray(completed) && completed.includes(id)
    ),
    dismissed: dismissed === true,
  };
};
