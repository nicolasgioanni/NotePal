import "server-only";

import { userRef } from "@/lib/firebase-admin";
import { NEW_GETTING_STARTED } from "@/lib/getting-started";
import { UserUpdateData } from "@/models/types";

// Unauthenticated helpers for Auth.js callbacks. They live outside the
// "use server" module so they can never be exposed as server actions.

export const getUserById = async (userId: string) => {
  const snapshot = await userRef(userId).get();
  return snapshot.exists ? snapshot.data() : null;
};

export const updateUserById = async (userId: string, data: UserUpdateData) => {
  await userRef(userId).update({ ...data });
};

/** Gives a newly created account the "Getting started" checklist. */
export const startGettingStarted = async (userId: string) => {
  await userRef(userId).set(
    { gettingStarted: NEW_GETTING_STARTED },
    { merge: true }
  );
};
