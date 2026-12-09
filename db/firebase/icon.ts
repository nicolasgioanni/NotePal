"use server";

import { FieldValue } from "firebase-admin/firestore";
import { requireUserId } from "@/lib/auth";
import { userRef } from "@/lib/firebase-admin";
import { isEmojiIcon } from "@/lib/icon";
import { collectionNames, type ListEntity } from "@/lib/query-keys";

/**
 * Sets or removes (null) the emoji icon of one of the signed-in user's
 * notes, folders, flashcard decks or quizzes. Only the `icon` field can
 * change here, it has to be a single emoji, and `update` fails if the item
 * doesn't exist, so this can't create anything or touch another user's data.
 */
export const setItemIcon = async (
  entity: ListEntity,
  id: string,
  icon: string | null
) => {
  const userId = await requireUserId();

  if (!Object.hasOwn(collectionNames, entity)) {
    throw new Error("Invalid item type.");
  }
  if (typeof id !== "string" || !id || id.includes("/")) {
    throw new Error("Invalid item.");
  }
  if (icon !== null && !isEmojiIcon(icon)) {
    throw new Error("Invalid icon.");
  }

  await userRef(userId)
    .collection(collectionNames[entity])
    .doc(id)
    .update({ icon: icon ?? FieldValue.delete() });
};
