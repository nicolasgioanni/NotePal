"use client";

import { useEffect } from "react";
import {
  hashKey,
  skipToken,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";

/**
 * Starts a realtime listener. Call `set` with each new value and return the
 * unsubscribe function.
 */
export type Listen<T> = (
  set: (data: T) => void,
  queryClient: QueryClient
) => () => void;

// One Firestore listener per query key, shared by every component that
// uses it (e.g. the editor's layout, page and title all read the same note).
const listeners = new Map<string, { users: number; unsubscribe: () => void }>();

/**
 * Realtime Firestore data stored in the TanStack Query cache.
 *
 * Firestore pushes updates, so there is nothing to fetch: the listener writes
 * each snapshot into the cache. Because the cache outlives the component,
 * going back to a page shows its data immediately (no loading state) while
 * the listener re-attaches, and mutations can update it optimistically.
 *
 * Returns undefined until the first value arrives.
 */
export function useLiveQuery<T>(
  key: QueryKey,
  listen: Listen<T>,
  enabled: boolean
): T | undefined {
  const queryClient = useQueryClient();
  const hash = hashKey(key);

  useEffect(() => {
    if (!enabled) return;

    let entry = listeners.get(hash);
    if (!entry) {
      const unsubscribe = listen(
        (data) => queryClient.setQueryData(key, data),
        queryClient
      );
      entry = { users: 0, unsubscribe };
      listeners.set(hash, entry);
    }
    entry.users++;

    const current = entry;
    return () => {
      current.users--;
      if (current.users === 0) {
        current.unsubscribe();
        listeners.delete(hash);
      }
    };
    // `hash` stands for `key`, and `listen` only depends on what's in the key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, hash, queryClient]);

  // skipToken: never fetch, just read (and re-render on) the cached value.
  return useQuery<T>({ queryKey: key, queryFn: skipToken }).data;
}
