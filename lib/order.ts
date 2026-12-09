import { generateKeyBetween } from "fractional-indexing";
import type { TreeEntity } from "@/lib/query-keys";

// Sidebar order. Every item can carry an `order` key: a fractional index, a
// string that sorts between its neighbours' keys, so moving an item rewrites
// that one item and nothing else.
//
// Items that were never moved have no `order`. They get a key derived from
// their kind and id, which sorts them exactly as before (folders, notes,
// decks, quizzes, each by id) and is a valid fractional index itself, so a
// moved item can be placed between two items that have never been touched.

const kindRank: Record<TreeEntity, number> = {
  folders: 0,
  documents: 1,
  flashcardDecks: 2,
  quizzes: 3,
};

/** The key an item sorts by among its siblings. */
export const orderKey = (
  entity: TreeEntity,
  item: { id?: string; order?: string | null }
) =>
  item.order ||
  // "a<n>" is the integer part; the id is the fraction (which can't end in 0).
  `a${kindRank[entity]}${(item.id ?? "").replace(/[^0-9A-Za-z]/g, "")}V`;

export const compareKeys = (a: string, b: string) =>
  a < b ? -1 : a > b ? 1 : 0;

/** A key that sorts after `before` and before `after` (null = no neighbour). */
export const keyBetween = (before?: string | null, after?: string | null) => {
  try {
    return generateKeyBetween(before ?? null, after ?? null);
  } catch {
    // Two neighbours with the same key (e.g. written by two tabs at once):
    // nothing fits between them, so settle for right after the first.
    return generateKeyBetween(before ?? null, null);
  }
};

/** Whether a value sent by a client is a usable order key. */
export const isOrderKey = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^[0-9A-Za-z]{2,200}$/.test(value)) {
    return false;
  }
  try {
    generateKeyBetween(value, null);
    return true;
  } catch {
    return false;
  }
};
