"use server";

import { requireUserId } from "@/lib/auth";
import {
  byokAvailable,
  listProviderModels as list,
  readUserKey,
} from "@/lib/ai/byok";
import {
  BYOK_PROVIDER_IDS,
  type AiStatus,
  type ByokProvider,
  type ProviderModel,
} from "@/lib/ai/models";
import { openRouterEnabled } from "@/lib/ai/provider";
import { userRef } from "@/lib/firebase-admin";
import { OPENAI_MODEL } from "@/lib/openai";

// (Saving and removing a key is a route, /api/ai/key, not an action.)

/** What the model picker and the settings page need to know. */
export const getAiStatus = async (): Promise<AiStatus> => {
  const userId = await requireUserId();
  const saved = (await userRef(userId).get()).get("byok") ?? {};
  const keys: AiStatus["keys"] = {};
  for (const provider of BYOK_PROVIDER_IDS) {
    const last4 = saved[provider]?.last4;
    if (typeof last4 === "string") keys[provider] = { last4 };
  }
  return {
    openRouter: openRouterEnabled(),
    defaultModel: OPENAI_MODEL,
    byokAvailable: byokAvailable(),
    keys,
  };
};

/**
 * The chat models of a provider the signed-in user saved a key for, asked
 * for from the provider with that key, so the list is always current.
 */
export const listProviderModels = async (
  provider: ByokProvider
): Promise<ProviderModel[]> => {
  const userId = await requireUserId();
  if (!BYOK_PROVIDER_IDS.includes(provider)) throw new Error("Unknown provider.");
  const apiKey = await readUserKey(userId, provider);
  if (!apiKey) return [];
  return list(provider, apiKey);
};
