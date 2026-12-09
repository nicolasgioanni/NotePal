import "server-only";

import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Per-IP limits for the endpoints that cost money (model calls) or create
// data (demo accounts). Uses Upstash Redis through the Vercel KV env vars;
// without them (e.g. local dev) nothing is limited.
//
// For the AI endpoints these are an abuse guard only, set well above what
// one person uses: what a user may use in a day is decided by their daily
// AI usage limit (lib/usage.ts).

const redis =
  process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
    ? new Redis({
        url: process.env.KV_REST_API_URL,
        token: process.env.KV_REST_API_TOKEN,
      })
    : null;

const LIMITS = {
  /** Editor autocomplete and "Ask AI" edits. */
  generate: [300, "1 d"],
  /** Chat with a note. */
  chat: [300, "1 d"],
  /** Workspace AI chat (each message can take several model calls). */
  assistant: [300, "1 d"],
  /** Flashcard and quiz generation. */
  study: [100, "1 d"],
  /** "Explain" chat on a quiz question. */
  explain: [300, "1 d"],
  /** AI grading of short quiz answers. */
  grade: [300, "1 d"],
  /** Attempts to save an API key (each is checked with its provider). */
  byokKey: [20, "1 h"],
  /** REST API requests, per API key. */
  apiMinute: [60, "1 m"],
  apiDay: [2000, "1 d"],
  /** OAuth: app registrations per IP, and token requests per app. */
  oauthRegister: [30, "1 h"],
  oauthToken: [120, "1 h"],
  /** MCP tool calls, per user: all of them, and those that write. */
  mcp: [600, "1 h"],
  mcpWrite: [120, "1 h"],
  /** "Ask AI" on the docs: per visitor, and for the whole site. */
  docsAsk: [10, "1 d"],
  docsAskAll: [300, "1 d"],
  /** New demo accounts. */
  demo: [10, "1 h"],
  /** Files imported as notes, and Word exports (CPU only, no AI). */
  import: [100, "1 d"],
  export: [200, "1 d"],
  /** "Clean up with AI" on an imported PDF. */
  importCleanup: [50, "1 d"],
  /** Notes written from a lecture's transcript. */
  lecture: [30, "1 d"],
  /**
   * Parts of lecture audio transcribed (each is up to 4 MB). A 30-minute
   * recording is 6 parts; an uploaded file of that length is up to 17.
   */
  lectureAudio: [100, "1 d"],
  /** Feature requests (/ideas): ideas posted per user and per IP, votes per user. */
  ideaUser: [5, "1 d"],
  ideaIp: [20, "1 d"],
  ideaVote: [200, "1 d"],
} satisfies Record<string, [number, Duration]>;

export type LimitName = keyof typeof LIMITS;

const limiters = new Map<LimitName, Ratelimit>();

const limiter = (name: LimitName) => {
  let found = limiters.get(name);
  if (!found && redis) {
    const [tokens, window] = LIMITS[name];
    found = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(tokens, window),
      prefix: `notepal:ratelimit:${name}`,
    });
    limiters.set(name, found);
  }
  return found;
};

/**
 * Counts one request against `name` for something other than an IP (an API
 * key, a user). Resolves to the limiter's answer, or null when there is no
 * Redis or it is down (the request is then allowed).
 */
export const limitBy = (name: LimitName, id: string) =>
  limiter(name)
    ?.limit(id)
    .catch((error) => {
      console.error("Rate limit check failed:", error);
      return null;
    }) ?? Promise.resolve(null);

/** The caller's IP. Vercel sets x-forwarded-for, so the first entry is real. */
export const clientIp = (headers: Headers) =>
  headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  headers.get("x-real-ip") ||
  "unknown";

/**
 * Counts one request against `name` for this IP. Returns a 429 Response when
 * over the limit, otherwise null.
 *
 * Fails open: if Redis is down, the request is allowed rather than taking
 * the feature down with it.
 */
export async function rateLimit(
  name: LimitName,
  headers: Headers
): Promise<Response | null> {
  const result = await limiter(name)
    ?.limit(clientIp(headers))
    .catch((error) => {
      console.error("Rate limit check failed:", error);
      return null;
    });

  if (!result || result.success) return null;

  return Response.json(
    { error: "Too many requests from this network today. Try again later." },
    {
      status: 429,
      headers: {
        "X-RateLimit-Limit": result.limit.toString(),
        "X-RateLimit-Remaining": result.remaining.toString(),
        "X-RateLimit-Reset": result.reset.toString(),
      },
    }
  );
}
