"use server";

import { requireUserId } from "@/lib/auth";
import { isOrderKey } from "@/lib/order";
import { treeEntities, type TreeEntity } from "@/lib/query-keys";
import { moveItemTo } from "@/lib/workspace";

const ID = /^[A-Za-z0-9_-]{1,128}$/;
const isId = (value: unknown): value is string =>
  typeof value === "string" && ID.test(value);

/**
 * Moves one of the signed-in user's items (note, folder, deck or quiz) to a
 * folder, or to the top level with `null`, at the position given by `order`
 * (see lib/order.ts). Only `parentFolderId` and `order` change, and only on
 * that one item.
 *
 * Everything is looked up under the user's own collections, so the target
 * can't be someone else's folder. It also can't be a folder in the trash,
 * and a folder can't go into itself or into anything inside it.
 */
export const moveItem = async (
  entity: TreeEntity,
  id: string,
  parentFolderId: string | null,
  order: string
) => {
  const userId = await requireUserId();

  if (!treeEntities.includes(entity)) throw new Error("Invalid item type.");
  if (!isId(id)) throw new Error("Invalid item.");
  if (parentFolderId !== null && !isId(parentFolderId)) {
    throw new Error("Invalid folder.");
  }
  if (!isOrderKey(order)) throw new Error("Invalid position.");

  try {
    await moveItemTo(userId, entity, id, parentFolderId, order);
  } catch (error) {
    // The message is for the user either way.
    throw new Error((error as Error).message);
  }
};
