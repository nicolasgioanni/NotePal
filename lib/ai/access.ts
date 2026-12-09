import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { readUserKey } from "@/lib/ai/byok";
import {
  anthropicCalls,
  createTokenMeter,
  openAiCalls,
  type AiCalls,
  type TokenMeter,
} from "@/lib/ai/calls";
import { includedModel, parseOwnModel } from "@/lib/ai/models";
import { GOOGLE_URL, openRouterEnabled, sharedProvider } from "@/lib/ai/provider";
import { userRef } from "@/lib/firebase-admin";
import { resolveSettings } from "@/lib/settings";
import { addUsage, usageLimitResponse } from "@/lib/usage";
import {
  DAILY_USAGE,
  percentOf,
  usageUnits,
  usedToday,
} from "@/lib/usage-config";

// The one way an AI route gets a model, and the one place its usage is
// recorded. Someone who chose a model of a provider they saved their own
// key for uses that key, and nothing is counted here. Everyone else gets the
// app's client, and the tokens the request uses, times the model's
// multiplier, count against the account's daily limit (usageUnits in
// lib/usage-config.ts):
//
// - With nothing left of the day's limit, the request is refused.
// - Usage is recorded while the request runs, not only when it ends: each
//   time it has used another 1% of the day's limit, and once more at the end
//   (`settle`). So a request that is cut short (the browser goes away, the
//   function runs out of time) has still been counted up to that point.
// - `text`, `json` and `stream` settle themselves after each call. The chat
//   agent, which makes its own calls, counts them on `meter`, stops when
//   `limitReached`, and the route settles at the end.
//
// Not a "use server" file (it takes a user id).

export type AiAccess = AiCalls & {
  /** Whose API the calls go to. */
  provider: "openai" | "anthropic" | "google" | "openrouter";
  model: string;
  /** True when the call is made with the user's own API key. */
  byok: boolean;
  /**
   * Where a model call made with the SDK client directly is counted (see
   * createTokenMeter in lib/ai/calls.ts). Not set with the user's own key.
   */
  meter?: TokenMeter;
  /**
   * Records the usage that isn't recorded yet, and resolves with what the
   * request has used in all, as a percentage of the account's daily limit
   * (0 with the user's own key).
   */
  settle: () => Promise<number>;
  /** True once the account has nothing left of the day's limit. */
  limitReached: () => boolean;
  /** Takes the usage back, for a request that failed before any output. */
  refund: () => Promise<void>;
  /**
   * The SDK client behind the calls, for the chat agent, which runs a tool
   * loop in each provider's own format (lib/ai-chat/agent.ts). Exactly one
   * is set.
   */
  openai?: OpenAI;
  anthropic?: Anthropic;
};

/**
 * Returns the model for one AI request, or the Response to send back when
 * the user has reached the day's usage limit.
 */
export async function startAi(userId: string): Promise<AiAccess | Response> {
  const user = await userRef(userId).get();
  const chosen = resolveSettings(user.get("settings")).aiModel;

  const own = parseOwnModel(chosen);
  const ownKey =
    own && user.get("byok")?.[own.provider]
      ? await readUserKey(userId, own.provider)
      : null;
  if (own && ownKey) {
    const free = {
      provider: own.provider,
      model: own.model,
      byok: true,
      settle: async () => 0,
      limitReached: () => false,
      refund: async () => {},
    };
    if (own.provider === "anthropic") {
      const anthropic = new Anthropic({ apiKey: ownKey });
      return { ...free, ...anthropicCalls(anthropic, own.model), anthropic };
    }
    const openai = new OpenAI({
      apiKey: ownKey,
      ...(own.provider === "google" && { baseURL: GOOGLE_URL }),
    });
    return { ...free, ...openAiCalls(openai, own.model), openai };
  }

  const { client, defaultModel } = sharedProvider();
  // Otherwise only the curated models, each with its own multiplier. Without
  // OpenRouter there is one model (OPENAI_MODEL), with multiplier 1.
  // Nothing chosen is "Auto", which picks one of them.
  const curated = openRouterEnabled() ? includedModel(chosen) : null;
  const model = curated?.id ?? defaultModel;

  const multiplier = curated?.multiplier ?? 1;

  const daily = DAILY_USAGE;
  /** What the account has used today, as far as this request knows. */
  let known = usedToday(user.get("usage"));
  if (known >= daily) return usageLimitResponse();

  /** Units of this request that are recorded, or on their way to be. */
  let recorded = 0;
  let refunded = false;
  // One write at a time, in order.
  let writes: Promise<unknown> = Promise.resolve();

  const used = () => usageUnits(meter.tokens(), multiplier);
  const record = () => {
    const units = used() - recorded;
    if (units > 0 && !refunded) {
      recorded += units;
      writes = writes
        .then(() => addUsage(userId, units))
        .then(
          (total) => {
            known = total;
          },
          (error) => console.error("Recording AI usage failed:", error)
        );
    }
    return writes;
  };
  // While a request runs, its usage is recorded in steps of 1% of the limit.
  const meter = createTokenMeter(() => {
    if (used() - recorded >= daily / 100) void record();
  });
  const settle = async () => {
    await record();
    return percentOf(recorded, daily);
  };
  const calls = openAiCalls(client, model, meter);

  return {
    text: async (messages) => {
      try {
        return await calls.text(messages);
      } finally {
        await settle();
      }
    },
    json: async (messages, request) => {
      try {
        return await calls.json(messages, request);
      } finally {
        await settle();
      }
    },
    stream: async function* (messages, signal) {
      try {
        yield* calls.stream(messages, signal);
      } finally {
        // Before the stream ends, so the response stays open until then.
        await settle();
      }
    },
    openai: client,
    provider: openRouterEnabled() ? "openrouter" : "openai",
    model,
    byok: false,
    meter,
    settle,
    limitReached: () => known + used() - recorded >= daily,
    refund: async () => {
      refunded = true;
      await writes;
      const units = recorded;
      recorded = 0;
      if (units > 0) {
        await addUsage(userId, -units).catch((error) =>
          console.error("Refunding AI usage failed:", error)
        );
      }
    },
  };
}
