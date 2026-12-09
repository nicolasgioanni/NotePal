"use server";

import {
  FieldValue,
  type DocumentReference,
  type WriteBatch,
} from "firebase-admin/firestore";
import { requireUserId } from "@/lib/auth";
import { adminDb, userRef } from "@/lib/firebase-admin";
import { publishedRef } from "@/lib/published";
import {
  collectionNames,
  treeEntities,
  type TreeEntity,
} from "@/lib/query-keys";
import { trashItemFor } from "@/lib/workspace";

// The trash. "Deleting" a note, folder, deck or quiz sets `deletedAt` and
// leaves everything else alone, including `parentFolderId`, which is how a
// restored item finds its way back. A folder takes its contents along: they
// get the same `deletedAt` plus `trashedWith` (the folder's id), so the folder
// is one entry in the trash and comes back, or goes for good, as a unit.
//
// Every action works on the signed-in user's own collections only, and takes
// nothing from the client but the kind of item and its id.

/** How long something stays in the trash before it's deleted for good. */
const TRASH_DAYS = 30;

const entities = treeEntities;
const ID = /^[A-Za-z0-9_-]{1,128}$/;

const itemRef = (userId: string, entity: unknown, id: unknown) => {
  if (!entities.includes(entity as TreeEntity)) {
    throw new Error("Invalid item type.");
  }
  if (typeof id !== "string" || !ID.test(id)) {
    throw new Error("Invalid item.");
  }
  return userRef(userId)
    .collection(collectionNames[entity as TreeEntity])
    .doc(id);
};

type Write = (batch: WriteBatch) => void;

/** Commits the writes in batches (a batch holds at most 500). */
const commit = async (writes: Write[]) => {
  for (let i = 0; i < writes.length; i += 500) {
    const batch = adminDb().batch();
    writes.slice(i, i + 500).forEach((write) => write(batch));
    await batch.commit();
  }
};

/** Everything that went to the trash together with this folder. */
const trashedWith = async (userId: string, folderId: string) => {
  const snapshots = await Promise.all(
    entities.map((entity) =>
      userRef(userId)
        .collection(collectionNames[entity])
        .where("trashedWith", "==", folderId)
        .get()
    )
  );
  return snapshots.flatMap((snapshot) => snapshot.docs.map((doc) => doc.ref));
};

/**
 * Deletes the items for good. Quizzes take their practice data with them,
 * and published items their public page.
 */
const deleteForGood = async (userId: string, refs: DocumentReference[]) => {
  const user = userRef(userId);
  const quizIds = refs
    .filter((ref) => ref.parent.id === collectionNames.quizzes)
    .map((ref) => ref.id);

  const quizData = await Promise.all(
    quizIds.flatMap((quizId) => [
      user.collection("practice-quizzes").where("quizId", "==", quizId).get(),
      user.collection("quiz-results").where("quizId", "==", quizId).get(),
    ])
  );
  // Notes, decks and quizzes can each have a public page.
  const itemRefs = refs.filter(
    (ref) => ref.parent.id !== collectionNames.folders
  );
  const items = itemRefs.length ? await adminDb().getAll(...itemRefs) : [];
  const publicPages = items.flatMap((item) => {
    const slug: unknown = item.data()?.publishedSlug;
    return typeof slug === "string" && slug ? [publishedRef(slug)] : [];
  });

  const all = [
    ...refs,
    ...quizData.flatMap((snapshot) => snapshot.docs.map((doc) => doc.ref)),
    ...publicPages,
  ];
  await commit(all.map((ref) => (batch) => batch.delete(ref)));
  return refs.length;
};

/** Moves an item to the trash. A folder takes everything inside it along. */
export const trashItem = async (entity: TreeEntity, id: string) => {
  const userId = await requireUserId();
  // Checks the kind of item and the id.
  itemRef(userId, entity, id);
  if (!(await trashItemFor(userId, entity, id))) {
    throw new Error("Item not found.");
  }
};

/**
 * Takes an item out of the trash, back to where it was. If that folder is
 * gone (or still in the trash), the item goes to the top level instead.
 */
export const restoreItem = async (entity: TreeEntity, id: string) => {
  const userId = await requireUserId();
  const ref = itemRef(userId, entity, id);

  const snapshot = await ref.get();
  if (!snapshot.exists) throw new Error("Item not found.");
  const item = snapshot.data()!;
  if (!item.deletedAt) return;

  const restored = {
    deletedAt: FieldValue.delete(),
    trashedWith: FieldValue.delete(),
  };

  let parentIsGone = false;
  if (item.parentFolderId) {
    const parent = await userRef(userId)
      .collection(collectionNames.folders)
      .doc(item.parentFolderId)
      .get();
    parentIsGone = !parent.exists || !!parent.data()?.deletedAt;
  }

  const contents =
    entity === "folders" ? await trashedWith(userId, id) : [];
  await commit([
    (batch) =>
      batch.update(ref, {
        ...restored,
        ...(parentIsGone && { parentFolderId: null }),
      }),
    ...contents.map(
      (child): Write =>
        (batch) =>
          batch.update(child, restored)
    ),
  ]);
};

/** Permanently deletes one item that is in the trash. */
export const deleteForever = async (entity: TreeEntity, id: string) => {
  const userId = await requireUserId();
  const ref = itemRef(userId, entity, id);

  const snapshot = await ref.get();
  if (!snapshot.exists) return;
  if (!snapshot.data()?.deletedAt) {
    throw new Error("Only items in the trash can be deleted permanently.");
  }

  const contents =
    entity === "folders" ? await trashedWith(userId, id) : [];
  await deleteForGood(userId, [ref, ...contents]);
};

/** Deletes what's in the trash: all of it, or only what's older than `before`. */
const purge = async (userId: string, before?: Date) => {
  const snapshots = await Promise.all(
    entities.map((entity) => {
      const items = userRef(userId).collection(collectionNames[entity]);
      return (
        before
          ? items.where("deletedAt", "<", before)
          : items.where("deletedAt", ">", new Date(0))
      ).get();
    })
  );
  const refs = snapshots.flatMap((snapshot) =>
    snapshot.docs.map((doc) => doc.ref)
  );
  return refs.length ? deleteForGood(userId, refs) : 0;
};

/** Permanently deletes everything in the trash. */
export const emptyTrash = async () => {
  await purge(await requireUserId());
};

/**
 * Permanently deletes what has been in the trash for more than 30 days.
 * Called when the app loads and when the trash is opened, so no cron job is
 * needed. Returns how many items were removed.
 */
export const purgeExpiredTrash = async () => {
  const userId = await requireUserId();
  const cutoff = new Date(Date.now() - TRASH_DAYS * 24 * 60 * 60 * 1000);
  return purge(userId, cutoff);
};
