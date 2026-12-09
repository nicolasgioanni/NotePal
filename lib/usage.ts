import "server-only";

import { adminDb, userRef } from "@/lib/firebase-admin";
import {
  DAILY_USAGE,
  nextReset,
  percentLeft,
  untilReset,
  usedToday,
  utcDay,
  type StoredUsage,
} from "@/lib/usage-config";

// Recording AI usage. What an account used today is the `usage` field of
// users/{uid}, which the browser can read (to show how much is left) but
// never write. Not a "use server" file: these take a user id, so they must
// never be callable from the client.

/**
 * Adds `units` to what the user used today (or takes them off, when
 * negative: a refund), in a transaction, and resolves with the new count.
 */
export async function addUsage(userId: string, units: number) {
  const ref = userRef(userId);
  return adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) throw new Error("User not found");
    const now = new Date();
    const used = Math.max(0, usedToday(snapshot.get("usage"), now) + units);
    const usage: StoredUsage = { used, day: utcDay(now) };
    tx.update(ref, { usage });
    return used;
  });
}

/** How much of today's limit a user has used, for the API. */
export async function getUsage(userId: string) {
  const snapshot = await userRef(userId).get();
  const now = new Date();
  const used = usedToday(snapshot.get("usage"), now);
  return {
    used,
    daily: DAILY_USAGE,
    percentLeft: percentLeft(used, DAILY_USAGE),
    resetsAt: nextReset(now),
  };
}

export const USAGE_LIMIT_REACHED = "usage_limit_reached";

/** The sentence shown to someone who has used up the day's limit. */
export const usageLimitMessage = () =>
  `You've reached today's AI usage limit. It resets at 00:00 UTC (${untilReset()}).`;

/** The 402 the app's own AI routes answer with when nothing is left. */
export const usageLimitResponse = () =>
  Response.json(
    {
      error: usageLimitMessage(),
      code: USAGE_LIMIT_REACHED,
      resetsAt: nextReset().toISOString(),
    },
    { status: 402 }
  );
