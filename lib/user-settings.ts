import "server-only";

import { userRef } from "@/lib/firebase-admin";
import { resolveSettings } from "@/lib/settings";

/** A user's saved preferences, read on the server (for the AI routes). */
export const getUserSettings = async (userId: string) => {
  const snapshot = await userRef(userId).get();
  return resolveSettings(snapshot.get("settings"));
};

/**
 * A sentence for the system prompt that makes the AI answer in the user's
 * chosen language, or nothing when they left it on "auto".
 */
export const languageInstruction = async (userId: string) => {
  const { aiLanguage } = await getUserSettings(userId);
  return aiLanguage === "auto"
    ? ""
    : ` Always write the text of your response in ${aiLanguage} (JSON keys stay as they are).`;
};
