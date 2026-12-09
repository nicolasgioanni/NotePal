"use server";

import { FieldValue } from "firebase-admin/firestore";
import { requireUserId } from "@/lib/auth";
import { userRef } from "@/lib/firebase-admin";

const DAY_MS = 86_400_000;
/** More cards than one study session can hold is not a real count. */
const MAX_CARDS = 500;

const utcDay = (millis: number) => new Date(millis).toISOString().slice(0, 10);

/**
 * Adds the cards of a finished flashcard study session to the user's count
 * for that day (users/{uid}/activity/{YYYY-MM-DD}). The day is the user's
 * local date, so the client sends it; it must be today in some time zone.
 */
export const recordCardsStudied = async (day: string, cards: number) => {
  const userId = await requireUserId();

  const now = Date.now();
  const today = [utcDay(now - DAY_MS), utcDay(now), utcDay(now + DAY_MS)];
  if (typeof day !== "string" || !today.includes(day)) {
    throw new Error("Invalid day");
  }
  if (!Number.isInteger(cards) || cards < 1 || cards > MAX_CARDS) {
    throw new Error("Invalid card count");
  }

  await userRef(userId)
    .collection("activity")
    .doc(day)
    .set({ cards: FieldValue.increment(cards) }, { merge: true });
};
