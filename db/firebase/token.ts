"use server";

import { requireUserId } from "@/lib/auth";
import { adminAuth } from "@/lib/firebase-admin";

/**
 * A Firebase custom token for the signed-in Auth.js user. The browser signs
 * in to Firebase with it so that firestore.rules can check
 * `request.auth.uid == userId` on every read.
 */
export const getFirebaseToken = async () => {
  const userId = await requireUserId();
  return adminAuth().createCustomToken(userId);
};
