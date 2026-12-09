import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { FieldValue } from "firebase-admin/firestore";
import OpenAI from "openai";
import { adminDb, userRef } from "@/lib/firebase-admin";
import {
  ownModelId,
  parseOwnModel,
  type ByokProvider,
  type ProviderModel,
} from "@/lib/ai/models";
import { GOOGLE_URL } from "@/lib/ai/provider";
import { OPENAI_MODEL } from "@/lib/openai";

// "Bring your own key": a user's own OpenAI, Anthropic or Google API key.
// Each is encrypted with AES-256-GCM before it is stored, in a collection
// the browser can't read (userSecrets/{uid}), and is only ever decrypted
// here to make a model call. users/{uid} holds just the last 4 characters,
// for the settings page. Not a "use server" file: these take a user id.

const secrets = (userId: string) =>
  adminDb().collection("userSecrets").doc(userId);

/** The 32-byte key from BYOK_ENCRYPTION_KEY (base64), or null if unset. */
const encryptionKey = () => {
  const value = process.env.BYOK_ENCRYPTION_KEY;
  if (!value) return null;
  const key = Buffer.from(value, "base64");
  if (key.length !== 32) {
    throw new Error("BYOK_ENCRYPTION_KEY must be 32 bytes, base64 encoded.");
  }
  return key;
};

export const byokAvailable = () => !!process.env.BYOK_ENCRYPTION_KEY;

/**
 * "v1.<iv>.<tag>.<ciphertext>", bound to the user and the provider, so a
 * stored value can't be moved to another account or another slot.
 */
const encrypt = (userId: string, provider: ByokProvider, plain: string) => {
  const key = encryptionKey();
  if (!key) throw new Error("Saving keys isn't set up on this deployment.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`${userId}:${provider}`));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data]
    .map((part) => (typeof part === "string" ? part : part.toString("base64")))
    .join(".");
};

const decrypt = (userId: string, provider: ByokProvider, stored: string) => {
  const key = encryptionKey();
  const [version, iv, tag, data] = stored.split(".");
  if (!key || version !== "v1" || !iv || !tag || !data) {
    throw new Error("Can't read the stored key.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
  decipher.setAAD(Buffer.from(`${userId}:${provider}`));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64")),
    decipher.final(),
  ]).toString("utf8");
};

/** Thrown when the provider says the key is wrong. */
export class InvalidKeyError extends Error {}

const NOT_CHAT =
  /audio|realtime|transcribe|tts|image|embedding|search|moderation|instruct|codex|whisper|dall-e|sora|live|robotics|computer-use|aqa|learnlm/i;

/**
 * The provider's chat models, asked for with the key itself. This doubles
 * as the check that a key works: a wrong one throws InvalidKeyError.
 */
export const listProviderModels = async (
  provider: ByokProvider,
  apiKey: string
): Promise<ProviderModel[]> => {
  if (provider === "openai") {
    try {
      const models: ProviderModel[] = [];
      for await (const model of new OpenAI({ apiKey, maxRetries: 1 }).models.list()) {
        if (/^(gpt-|o\d|chatgpt-)/.test(model.id) && !NOT_CHAT.test(model.id)) {
          models.push({ id: model.id, name: model.id });
        }
      }
      return models.sort((a, b) => b.id.localeCompare(a.id));
    } catch (error) {
      if (
        error instanceof OpenAI.AuthenticationError ||
        error instanceof OpenAI.PermissionDeniedError
      ) {
        throw new InvalidKeyError();
      }
      throw error;
    }
  }

  if (provider === "anthropic") {
    try {
      const models: ProviderModel[] = [];
      for await (const model of new Anthropic({ apiKey, maxRetries: 1 }).models.list()) {
        models.push({ id: model.id, name: model.display_name || model.id });
      }
      return models;
    } catch (error) {
      if (
        error instanceof Anthropic.AuthenticationError ||
        error instanceof Anthropic.PermissionDeniedError
      ) {
        throw new InvalidKeyError();
      }
      throw error;
    }
  }

  // Google: the key goes in a header, never in the URL.
  const response = await fetch(
    `${GOOGLE_URL.replace(/\/openai\/$/, "")}/models?pageSize=1000`,
    {
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    }
  );
  if ([400, 401, 403].includes(response.status)) throw new InvalidKeyError();
  if (!response.ok) throw new Error(`Google answered ${response.status}`);
  const { models = [] } = (await response.json()) as {
    models?: {
      name: string;
      displayName?: string;
      supportedGenerationMethods?: string[];
    }[];
  };
  return models
    .map((model) => ({ ...model, id: model.name.replace(/^models\//, "") }))
    .filter(
      (model) =>
        model.id.startsWith("gemini-") &&
        !NOT_CHAT.test(model.id) &&
        model.supportedGenerationMethods?.includes("generateContent")
    )
    .map(({ id, displayName }) => ({ id, name: displayName || id }))
    .sort((a, b) => b.id.localeCompare(a.id));
};

/** The model a newly saved key starts on. The user can change it at once. */
const firstModel = (provider: ByokProvider, models: ProviderModel[]) => {
  const has = (id: string) => models.some((model) => model.id === id);
  if (provider === "openai" && has(OPENAI_MODEL)) return OPENAI_MODEL;
  if (provider === "anthropic" && has("claude-opus-5-5")) return "claude-opus-5-5";
  if (provider === "google") {
    const flash = models.find((model) => /^gemini-[\d.]+-flash$/.test(model.id));
    if (flash) return flash.id;
  }
  return models[0]?.id;
};

/**
 * Checks the key with its provider, stores it, and makes one of the
 * provider's models the user's current model (a key does nothing until a
 * model of its provider is chosen). Returns the last 4 characters and that
 * model. Throws InvalidKeyError when the provider rejects the key.
 */
export const saveUserKey = async (
  userId: string,
  provider: ByokProvider,
  apiKey: string
) => {
  const models = await listProviderModels(provider, apiKey);
  const model = firstModel(provider, models);
  const last4 = apiKey.slice(-4);

  const batch = adminDb().batch();
  batch.set(
    secrets(userId),
    { keys: { [provider]: encrypt(userId, provider, apiKey) }, updatedAt: new Date() },
    { merge: true }
  );
  batch.update(userRef(userId), {
    [`byok.${provider}`]: { last4 },
    ...(model && { "settings.aiModel": ownModelId(provider, model) }),
  });
  await batch.commit();
  return { last4, model: model ?? null };
};

/** Deletes a key. If its provider's model was in use, the default takes over. */
export const removeUserKey = async (userId: string, provider: ByokProvider) => {
  const user = await userRef(userId).get();
  const inUse = parseOwnModel(user.get("settings")?.aiModel)?.provider === provider;

  const batch = adminDb().batch();
  batch.set(
    secrets(userId),
    { keys: { [provider]: FieldValue.delete() } },
    { merge: true }
  );
  batch.update(userRef(userId), {
    [`byok.${provider}`]: FieldValue.delete(),
    ...(inUse && { "settings.aiModel": "" }),
  });
  await batch.commit();
};

/** The user's decrypted key for a provider, or null if there is none (or it can't be read). */
export const readUserKey = async (userId: string, provider: ByokProvider) => {
  const stored = (await secrets(userId).get()).get("keys")?.[provider];
  if (typeof stored !== "string") return null;
  try {
    return decrypt(userId, provider, stored);
  } catch (error) {
    // E.g. the encryption secret was changed. Never log the stored value.
    console.error("A stored API key can't be decrypted:", (error as Error).message);
    return null;
  }
};

/** Deletes the stored keys of deleted accounts. */
export const deleteUserKeys = (userIds: string[]) =>
  Promise.all(userIds.map((id) => secrets(id).delete()));
