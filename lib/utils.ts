import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Milliseconds for a date that may be a Date (set optimistically) or a
 * Firestore Timestamp (read from a listener).
 */
/**
 * Whether a new chat is still waiting for its AI-written title, in which
 * case a placeholder is shown instead of the stand-in. Gives up after a
 * minute, so a title that never arrives can't leave the chat nameless.
 */
export function isTitlePending(chat?: {
  titlePending?: boolean;
  createdAt: unknown;
}) {
  return !!chat?.titlePending && Date.now() - toMillis(chat.createdAt) < 60_000;
}

export function toMillis(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof (value as { toMillis?: unknown })?.toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}
