"use server";

import { requireUserId } from "@/lib/auth";
import { userRef } from "@/lib/firebase-admin";
import { collectionNames } from "@/lib/query-keys";
import type { FavoritableEntity } from "@/lib/item-state";

// Favorites and "recently opened". The client only says which item and
// whether it's a favorite; the timestamps are set here, and nothing else on
// the item can be changed through these actions.

const ENTITIES: readonly string[] = ["documents", "flashcardDecks", "quizzes"];
const ITEM_ID = /^[A-Za-z0-9]{20}$/;

/** The signed-in user's item, after checking the arguments from the client. */
const itemRef = async (entity: FavoritableEntity, id: string) => {
  const userId = await requireUserId();
  if (!ENTITIES.includes(entity) || typeof id !== "string" || !ITEM_ID.test(id)) {
    throw new Error("Invalid item");
  }
  return userRef(userId).collection(collectionNames[entity]).doc(id);
};

export const setFavorite = async (
  entity: FavoritableEntity,
  id: string,
  favorited: boolean
) => {
  const ref = await itemRef(entity, id);
  if (typeof favorited !== "boolean") throw new Error("Invalid value");

  // update() fails if the item doesn't exist, so this can't create documents.
  await ref.update({ favoritedAt: favorited ? Date.now() : null });
};

/** Records that the user opened an item, for the "recently visited" lists. */
export const markOpened = async (entity: FavoritableEntity, id: string) => {
  const ref = await itemRef(entity, id);
  await ref.update({ lastOpenedAt: Date.now() });
};
