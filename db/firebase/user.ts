"use server";

import { FieldValue } from "firebase-admin/firestore";
import { requireUserId } from "@/lib/auth";
import { deleteUserData } from "@/lib/demo";
import { adminDb, userRef } from "@/lib/firebase-admin";
import {
  gettingStartedChangeSchema,
  type GettingStartedChange,
} from "@/lib/getting-started";
import {
  DELETE_ACCOUNT_CONFIRMATION,
  MAX_NAME_LENGTH,
  settingsSchema,
  type UserSettings,
} from "@/lib/settings";
import { UserUpdateData } from "@/models/types";

export const updateUser = async (data: UserUpdateData) => {
  const userId = await requireUserId();

  const name = data.name?.trim();
  if (!name) {
    throw new Error("Name is required.");
  }
  if (name.length > MAX_NAME_LENGTH) {
    throw new Error("That name is too long.");
  }

  // Only the display name can be changed from the client.
  await userRef(userId).update({ name });
};

/**
 * Saves some of the user's preferences. Only known settings with valid
 * values are accepted, and each is written to its own `settings.<key>`
 * field, so changing one never touches the others.
 */
export const updateSettings = async (changes: Partial<UserSettings>) => {
  const userId = await requireUserId();

  const valid = settingsSchema.partial().parse(changes);
  const update = Object.fromEntries(
    Object.entries(valid).map(([key, value]) => [`settings.${key}`, value])
  );
  if (Object.keys(update).length === 0) return;

  await userRef(userId).update(update);
};

/**
 * Saves progress on the "Getting started" checklist: ticks or unticks one
 * item and/or hides or shows the list. Only known item ids are accepted,
 * and each part is written to its own `gettingStarted.<key>` field.
 */
export const updateGettingStarted = async (change: GettingStartedChange) => {
  const userId = await requireUserId();

  const { item, done, dismissed } = gettingStartedChangeSchema.parse(change);
  const update: Record<string, unknown> = {};
  if (item) {
    update["gettingStarted.completed"] =
      done === false ? FieldValue.arrayRemove(item) : FieldValue.arrayUnion(item);
  }
  if (dismissed !== undefined) {
    update["gettingStarted.dismissed"] = dismissed;
  }
  if (Object.keys(update).length === 0) return;

  await userRef(userId).update(update);
};

/** How the signed-in user signs in, e.g. ["Google"]. */
export const getSignInMethods = async () => {
  const userId = await requireUserId();

  const [user, accounts] = await Promise.all([
    userRef(userId).get(),
    adminDb().collection("accounts").where("userId", "==", userId).get(),
  ]);
  if (user.get("isDemo")) return ["Demo account"];

  const providers = accounts.docs.map((account) => {
    const provider = String(account.get("provider"));
    return provider.charAt(0).toUpperCase() + provider.slice(1);
  });
  // Email sign-in (a magic link) doesn't create an account record.
  return providers.length > 0 ? [...new Set(providers)] : ["Email link"];
};

/**
 * Permanently deletes the signed-in user: everything under users/{uid}, the
 * Firebase Auth record, and the records Auth.js keeps about them. The client
 * signs out afterwards.
 */
export const deleteAccount = async (confirmation: string) => {
  const userId = await requireUserId();
  if (confirmation !== DELETE_ACCOUNT_CONFIRMATION) {
    throw new Error("Confirmation doesn't match.");
  }

  const db = adminDb();
  const email = (await userRef(userId).get()).get("email");

  // Auth.js's own collections (see @auth/firebase-adapter).
  const authRecords = await Promise.all([
    db.collection("accounts").where("userId", "==", userId).get(),
    db.collection("sessions").where("userId", "==", userId).get(),
    ...(typeof email === "string" && email
      ? [db.collection("verificationTokens").where("identifier", "==", email).get()]
      : []),
  ]);
  await Promise.all(
    authRecords.flatMap((records) => records.docs.map((doc) => doc.ref.delete()))
  );

  await deleteUserData([userId]);
};
