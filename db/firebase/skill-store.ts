import "server-only";

import { userRef } from "@/lib/firebase-admin";

// Reads a skill for /api/ai-chat. Like chat-store.ts, this takes a user id,
// so it lives outside the "use server" module and can never be called from
// the browser.

export const skillsOf = (userId: string) => userRef(userId).collection("skills");

/** The user's skill with this id. Null when there is none (any more). */
export const findSkill = async (
  userId: string,
  id: string
): Promise<{ id: string; name: string; body: string } | null> => {
  // Ids are Firestore auto ids. Anything else is refused, not resolved.
  if (!/^[A-Za-z0-9]{1,40}$/.test(id)) return null;
  const data = (await skillsOf(userId).doc(id).get()).data();
  return data ? { id, name: String(data.name), body: String(data.body) } : null;
};
