"use server";

import { requireUserId } from "@/lib/auth";
import {
  createApiKey as create,
  listApiKeys as list,
  MAX_KEY_NAME,
  revokeApiKey as revoke,
} from "@/lib/api-keys";

/** The signed-in user's API keys (never the keys themselves). */
export const listApiKeys = async () => list(await requireUserId());

/**
 * Makes an API key for the signed-in user. The full key is in the result
 * and nowhere else: it can't be shown again.
 */
export const createApiKey = async (name: string) => {
  const userId = await requireUserId();
  const label = typeof name === "string" ? name.trim() : "";
  if (!label || label.length > MAX_KEY_NAME) {
    return { error: "Give the key a name of up to 60 characters." };
  }
  try {
    return await create(userId, label);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Couldn't create the key." };
  }
};

export const revokeApiKey = async (id: string) => {
  const userId = await requireUserId();
  if (typeof id !== "string" || !/^[A-Za-z0-9]{20}$/.test(id)) {
    throw new Error("Invalid key.");
  }
  await revoke(userId, id);
};
