import { scoreOf } from "@/lib/quiz";
import { PracticeQuizResult } from "@/models/types";

/**
 * The attempts that count towards the best score and the trend: retries of
 * only the missed questions are left out (two questions at 100% isn't a
 * best), unless there is nothing else.
 */
export const rankedAttempts = (results: PracticeQuizResult[]) => {
  const full = results.filter((result) => !result.settings?.onlyMissed);
  return full.length ? full : results;
};

/** The highest-scoring attempt; the most recent one wins a tie. */
export const bestAttempt = (results: PracticeQuizResult[]) => {
  let best: PracticeQuizResult | undefined;
  let top = -1;
  rankedAttempts(results).forEach((result) => {
    const { percent } = scoreOf(result);
    const newer = !best || result.dateCreated > best.dateCreated;
    if (percent > top || (percent === top && newer)) {
      best = result;
      top = percent;
    }
  });
  return best;
};

/** How long an attempt took ("4m 12s"), if its start time was recorded. */
export const timeTaken = (result: PracticeQuizResult) => {
  if (!result.timeStarted) return undefined;
  const seconds = Math.round(
    (result.dateCreated.getTime() - result.timeStarted.getTime()) / 1000
  );
  if (!Number.isFinite(seconds) || seconds < 0) return undefined;
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

/** "Dec 4, 2026, 3:12 PM" in the user's locale. */
export const attemptDate = (date: Date) =>
  date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
