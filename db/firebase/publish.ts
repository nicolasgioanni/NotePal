"use server";

import { FieldValue } from "firebase-admin/firestore";
import { requireUserId } from "@/lib/auth";
import { adminDb, newDocId } from "@/lib/firebase-admin";
import {
  isPublishableType,
  publishableCollection,
  publishedRef,
} from "@/lib/published";
import type { PublishableType } from "@/lib/query-keys";

// Publishing a note, flashcard deck or quiz to the web. Both actions only
// touch the signed-in user's own item: its path is built from the session's
// user id, never from input.

const itemRef = (userId: string, type: unknown, id: unknown) => {
  if (!isPublishableType(type)) throw new Error("Invalid item type.");
  if (typeof id !== "string" || !id || id.includes("/")) {
    throw new Error("Invalid item.");
  }
  return publishableCollection(userId, type).doc(id);
};

/**
 * Makes an item viewable by anyone at /p/{slug} and returns the slug.
 * Publishing an already published item returns its existing slug.
 */
export const publishItem = async (
  type: PublishableType,
  id: string
): Promise<string> => {
  const userId = await requireUserId();
  const ref = itemRef(userId, type, id);

  return adminDb().runTransaction(async (tx) => {
    const item = await tx.get(ref);
    if (!item.exists || item.data()?.deletedAt) {
      throw new Error("Item not found");
    }

    const existing = item.data()?.publishedSlug;
    if (existing) return existing;

    // A random id nobody can guess; the server picks it, not the client.
    const slug = newDocId();
    tx.create(publishedRef(slug), {
      userId,
      type,
      itemId: id,
      publishedAt: new Date(),
    });
    tx.update(ref, { publishedSlug: slug });
    return slug;
  });
};

/** Takes an item off the web. Its link stops working straight away. */
export const unpublishItem = async (
  type: PublishableType,
  id: string
): Promise<void> => {
  const userId = await requireUserId();
  const ref = itemRef(userId, type, id);

  await adminDb().runTransaction(async (tx) => {
    const item = await tx.get(ref);
    if (!item.exists) throw new Error("Item not found");

    const slug = item.data()?.publishedSlug;
    if (!slug) return;
    tx.delete(publishedRef(slug));
    tx.update(ref, { publishedSlug: FieldValue.delete() });
  });
};
