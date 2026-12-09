import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { adminDb } from "@/lib/firebase-admin";

// API keys for the REST API (/api/v1) and the MCP server. A key is shown
// once, when it is made. Only its SHA-256 hash is stored, as the id of a
// document in apiKeys/, a collection the browser can't read, so a key is
// looked up by hash and can't be recovered from the database.
// Not a "use server" file: these take a user id.

export const MAX_API_KEYS = 5;
export const MAX_KEY_NAME = 60;
const KEY_PREFIX = "np_live_";
const KEY = /^np_live_[A-Za-z0-9]{40}$/;

export type ApiKeyInfo = {
  id: string;
  name: string;
  /** The start of the key, e.g. "np_live_a1B2", to tell keys apart. */
  prefix: string;
  createdAt: number;
  lastUsedAt: number | null;
};

const keys = () => adminDb().collection("apiKeys");

export const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

/** Compares two hashes without leaking where they differ. */
export const sameHash = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Random letters and digits (no bias: bytes over 247 are thrown away). */
export const randomToken = (length: number) => {
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  while (token.length < length) {
    for (const byte of randomBytes(length)) {
      if (byte < 248 && token.length < length) token += alphabet[byte % 62];
    }
  }
  return token;
};

const toInfo = (
  doc: FirebaseFirestore.QueryDocumentSnapshot
): ApiKeyInfo => ({
  id: doc.get("id"),
  name: doc.get("name"),
  prefix: doc.get("prefix"),
  createdAt: doc.get("createdAt").toMillis(),
  lastUsedAt: doc.get("lastUsedAt")?.toMillis() ?? null,
});

export const listApiKeys = async (userId: string) => {
  const snapshot = await keys().where("userId", "==", userId).get();
  return snapshot.docs.map(toInfo).sort((a, b) => b.createdAt - a.createdAt);
};

/** Makes a key. The returned `key` is the only time it exists in full. */
export const createApiKey = async (userId: string, name: string) => {
  const existing = await keys().where("userId", "==", userId).count().get();
  if (existing.data().count >= MAX_API_KEYS) {
    throw new Error(`You can have up to ${MAX_API_KEYS} API keys. Revoke one first.`);
  }
  const key = KEY_PREFIX + randomToken(40);
  const ref = keys().doc(sha256(key));
  await ref.create({
    id: randomToken(20),
    userId,
    name,
    prefix: key.slice(0, KEY_PREFIX.length + 4),
    createdAt: new Date(),
    lastUsedAt: null,
  });
  return { key, info: toInfo((await ref.get()) as FirebaseFirestore.QueryDocumentSnapshot) };
};

/** Deletes one of the user's keys. It stops working at once. */
export const revokeApiKey = async (userId: string, id: string) => {
  const snapshot = await keys().where("userId", "==", userId).get();
  const found = snapshot.docs.find((doc) => doc.get("id") === id);
  if (found) await found.ref.delete();
};

export const looksLikeApiKey = (token: string) => KEY.test(token);

/**
 * The owner of a key, or null if there is no such key. `lastUsedAt` is
 * updated at most every few minutes, to keep it to one write per burst.
 */
export const verifyApiKey = async (key: string) => {
  if (!KEY.test(key)) return null;
  const hash = sha256(key);
  const doc = await keys().doc(hash).get();
  if (!doc.exists || !sameHash(doc.id, hash)) return null;

  const lastUsed: number = doc.get("lastUsedAt")?.toMillis() ?? 0;
  if (Date.now() - lastUsed > 5 * 60 * 1000) {
    doc.ref
      .update({ lastUsedAt: new Date() })
      .catch((error) => console.error("Couldn't record key use:", error));
  }
  return { userId: doc.get("userId") as string, keyId: doc.get("id") as string };
};

/** Deletes every key of deleted accounts. */
export const deleteApiKeysOf = async (userIds: string[]) => {
  for (const userId of userIds) {
    const snapshot = await keys().where("userId", "==", userId).get();
    await Promise.all(snapshot.docs.map((doc) => doc.ref.delete()));
  }
};
