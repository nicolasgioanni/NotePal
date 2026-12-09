// AI usage: how much AI each account can use in a day, how a request is
// counted against that, and how the daily reset is worked out. Shared by the
// server (lib/usage.ts, which records it) and the browser (which shows how
// much is left), so nothing here may import server-only code.
//
// There are no credits to count. An account has a daily limit, people see
// it as a percentage that starts at 100% and goes down as they use AI, and
// what a request uses follows the tokens the model reports: the tokens it
// read (the prompt, the notes sent with it, and all of that again for every
// round of tool calls) and the tokens it wrote. A token is about 4
// characters.
//
// Usage is counted in units. One unit is one input token on a model with
// multiplier 1.

/** How many units an account can use each UTC day. Demo accounts get the same. */
export const DAILY_USAGE = 150_000;

/** An output token counts as this many input tokens. */
export const OUTPUT_WEIGHT = 5;

/** Transcribing one part (up to 5 minutes) of lecture audio: a fixed amount. */
export const LECTURE_AUDIO_USAGE = 15_000;

export type TokenUsage = { input: number; output: number };

/**
 * What a request that used these tokens counts for, in units:
 * (input + 5 x output) x the model's multiplier.
 */
export const usageUnits = ({ input, output }: TokenUsage, multiplier = 1) =>
  Math.ceil(multiplier * (input + OUTPUT_WEIGHT * output));

/**
 * Requests of typical sizes, for the table in the docs that shows what they
 * use. The token counts are rounded from requests made on the demo
 * workspace.
 */
export const USAGE_EXAMPLES: ({ name: string } & TokenUsage)[] = [
  { name: "A short question to NotePal AI", input: 2_000, output: 50 },
  {
    name: "A question it answers by searching and reading two notes",
    input: 8_000,
    output: 300,
  },
  {
    name: "A request that reads eight notes and writes a summary",
    input: 17_000,
    output: 600,
  },
  {
    name: "The longest answer one message can hold (about 3,000 words)",
    input: 2_000,
    output: 4_000,
  },
  { name: "An Ask AI edit or autocomplete in the editor", input: 300, output: 100 },
  { name: "10 flashcards from a one-page note", input: 1_000, output: 400 },
  { name: "A 10-question quiz from a one-page note", input: 1_200, output: 1_300 },
  { name: "Grading one short written quiz answer", input: 300, output: 50 },
  { name: "Writing the note from a 30-minute lecture", input: 6_000, output: 1_500 },
  { name: "Cleaning up a 5-page imported PDF", input: 3_000, output: 3_000 },
];

/** The `usage` field of users/{uid}. Only the server writes it. */
export type StoredUsage = {
  /** Units used on `day`. */
  used: number;
  /** The UTC day ("YYYY-MM-DD") the count belongs to. */
  day: string;
};

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

/** When usage next goes back to zero: 00:00 UTC. */
export const nextReset = (now = new Date()) =>
  new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );

/**
 * The units used today. Nothing runs at midnight: a stored count from an
 * earlier day (or none at all) simply counts as zero.
 */
export const usedToday = (stored: unknown, now = new Date()) => {
  const usage = stored as Partial<StoredUsage> | null | undefined;
  if (!usage || typeof usage.used !== "number" || usage.day !== utcDay(now)) {
    return 0;
  }
  return Math.max(0, usage.used);
};

/**
 * How much of the day's limit is left, as a whole percentage from 100 down
 * to 0. It is rounded down, so it moves as soon as something is used, but
 * it only shows 0 once nothing is left.
 */
export const percentLeft = (used: number, daily: number) =>
  used >= daily ? 0 : Math.max(1, Math.floor((1 - used / daily) * 100));

/** A share of the daily limit as a percentage, e.g. 0.4, 1.8 or 12. */
export const percentOf = (units: number, daily: number) => {
  const percent = (units / daily) * 100;
  return percent >= 10 ? Math.round(percent) : Math.round(percent * 10) / 10;
};

/** The same as text: "1.8%", "12%", or "less than 0.1%" for a sliver. */
export const percentText = (units: number, daily: number) => {
  const percent = percentOf(units, daily);
  return percent === 0 ? "less than 0.1%" : `${percent}%`;
};

/** "in 5 hours", "in 20 minutes": how long until the reset. */
export const untilReset = (now = new Date()) => {
  const minutes = Math.ceil((nextReset(now).getTime() - now.getTime()) / 60_000);
  if (minutes < 60) return `in ${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.round(minutes / 60);
  return `in ${hours} hour${hours === 1 ? "" : "s"}`;
};
