import { File, WandSparkles, Zap, type LucideIcon } from "lucide-react";

// Favorites and "recently opened" are two timestamps on the item itself
// (`favoritedAt`, `lastOpenedAt`; see models/types.ts). The lists are just
// the user's notes, decks and quizzes filtered and sorted by them, so an
// item in the trash drops out of both and comes back when it's restored,
// and a deleted one needs no cleanup.

/** The kinds of item that can be favorited and show up in "recent". */
export type FavoritableEntity = "documents" | "flashcardDecks" | "quizzes";

/** Where each kind opens, and the icon it shows until it's given its own. */
export const itemKinds: Record<
  FavoritableEntity,
  { fallback: LucideIcon; route: string }
> = {
  documents: { fallback: File, route: "documents" },
  flashcardDecks: { fallback: Zap, route: "flashcards" },
  quizzes: { fallback: WandSparkles, route: "quiz" },
};

export const itemHref = (entity: FavoritableEntity, id: string) =>
  `/${itemKinds[entity].route}/${id}`;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "Just now", "5m ago", "3h ago", "2d ago", then a short date. */
export const timeAgo = (time: number, now = Date.now()) => {
  const elapsed = Math.max(0, now - time);
  if (elapsed < MINUTE) return "Just now";
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h ago`;
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)}d ago`;
  return new Date(time).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};
