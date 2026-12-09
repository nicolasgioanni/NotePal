"use server";

import { requireUserId } from "@/lib/auth";
import { userRef } from "@/lib/firebase-admin";
import { createFolderFor } from "@/lib/workspace";
import { FolderCreateData, FolderUpdateData } from "@/models/types";

export const createFolder = async (data?: FolderCreateData) => {
  return createFolderFor(await requireUserId(), data);
};

export const updateFolder = async (folderId: string, data: FolderUpdateData) => {
  const userId = await requireUserId();

  const update: FolderUpdateData = {};
  if (data.title !== undefined) update.title = data.title;
  if (data.parentFolderId !== undefined)
    update.parentFolderId = data.parentFolderId;

  await userRef(userId).collection("folders").doc(folderId).update({ ...update });
};

/**
 * Renames one of the signed-in user's folders. Only the title can change
 * here, and `update` fails if the folder doesn't exist, so this can't create
 * a folder or touch another user's.
 */
export const renameFolder = async (folderId: string, title: string) => {
  const userId = await requireUserId();

  if (typeof folderId !== "string" || !folderId || folderId.includes("/")) {
    throw new Error("Invalid folder.");
  }
  const name = typeof title === "string" ? title.trim() : "";
  if (!name || name.length > 200) {
    throw new Error("Invalid folder name.");
  }

  await userRef(userId)
    .collection("folders")
    .doc(folderId)
    .update({ title: name });
};
