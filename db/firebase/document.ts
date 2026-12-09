"use server";

import { requireUserId } from "@/lib/auth";
import { adminDb, newDocId, userRef } from "@/lib/firebase-admin";
import { publishedRef } from "@/lib/published";
import { createNote } from "@/lib/workspace";
import {
  Document,
  DocumentCreateData,
  DocumentUpdateData,
} from "@/models/types";

const documents = (userId: string) => userRef(userId).collection("documents");

export const getDocumentById = async (docId: string) => {
  const userId = await requireUserId();

  const snapshot = await documents(userId).doc(docId).get();
  // Notes in the trash can't be used by the chat or the generators.
  if (!snapshot.exists || snapshot.data()?.deletedAt) {
    throw new Error("Document not found");
  }
  return JSON.stringify(snapshot.data() as Document);
};

/**
 * Creates a note and returns its id. The client may pass its own id so it
 * can show the note before this call finishes (see useCreateDocument).
 */
export const createDocument = async (data?: DocumentCreateData) => {
  return createNote(await requireUserId(), data);
};

export const updateDocument = async (
  docId: string,
  data: DocumentUpdateData
) => {
  const userId = await requireUserId();

  // Copy only the editable fields, so a client can't overwrite userId etc.
  const update: DocumentUpdateData = {};
  if (data.title !== undefined) update.title = data.title;
  if (data.markdown !== undefined) update.markdown = data.markdown;
  if (data.parentFolderId !== undefined)
    update.parentFolderId = data.parentFolderId;

  await documents(userId)
    .doc(docId)
    .update({ ...update, updatedAt: new Date() });
};

export const updateDocumentContent = async (
  docId: string,
  markdown: string
) => {
  await updateDocument(docId, { markdown });
};
