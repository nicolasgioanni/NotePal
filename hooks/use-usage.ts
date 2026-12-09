"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/db/firebase/config";
import {
  DAILY_USAGE,
  nextReset,
  percentLeft,
  usedToday,
  type StoredUsage,
} from "@/lib/usage-config";
import { useLiveQuery } from "@/lib/live-query";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUser } from "./use-current-user";
import { useFirebaseReady } from "./use-firebase-ready";

/**
 * How much of today's AI usage limit the user has left, live from the
 * `usage` field of users/{uid}. The server writes that field as AI is used;
 * the reset at 00:00 UTC is worked out here the same way the server does it
 * (lib/usage-config.ts).
 */
export const useUsage = () => {
  const userId = useCurrentUser()?.id;
  const ready = useFirebaseReady(userId);

  const stored = useLiveQuery<StoredUsage | null>(
    queryKeys.usage(userId),
    (set) =>
      onSnapshot(
        doc(db, "users", userId!),
        (snapshot) => set((snapshot.data()?.usage as StoredUsage) ?? null),
        (error) => {
          console.error("Error listening to AI usage:", error);
          set(null);
        }
      ),
    ready
  );

  // Re-render when the day turns over, so the reset shows on screen.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setTimeout(
      () => setNow(new Date()),
      Math.min(nextReset(now).getTime() - now.getTime() + 1_000, 2 ** 31 - 1)
    );
    return () => clearTimeout(timer);
  }, [now]);

  return {
    /** A whole percentage, from 100 down to 0. */
    percentLeft: percentLeft(usedToday(stored, now), DAILY_USAGE),
    resetsAt: nextReset(now),
    isLoaded: stored !== undefined,
  };
};

/** "5:00 PM": the reset time on the user's own clock. */
export const formatReset = (resetsAt: Date) =>
  resetsAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
