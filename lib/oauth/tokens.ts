import "server-only";

import { createHash } from "node:crypto";
import { randomToken, sameHash, sha256 } from "@/lib/api-keys";
import { adminDb } from "@/lib/firebase-admin";
import { markClientUsed, type OAuthClient } from "@/lib/oauth/clients";
import {
  ACCESS_TOKEN_TTL_MS,
  CODE_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
  SCOPE,
} from "@/lib/oauth/config";

// Authorization codes, access tokens and refresh tokens. Each is a random
// string that exists in full only in the response that issues it: the
// database holds its SHA-256 hash, as the document id, in collections the
// browser can't read. A "grant" is one user's approval of one app; it is
// what Settings > Connected apps lists, and deleting it deletes its tokens.
// Not a "use server" file: these take a user id.

const db = () => adminDb();
const codes = () => db().collection("oauthCodes");
const tokens = () => db().collection("oauthTokens");
const grants = () => db().collection("oauthGrants");

export class OAuthError extends Error {
  constructor(
    public code:
      | "invalid_request"
      | "invalid_client"
      | "invalid_grant"
      | "invalid_target"
      | "unsupported_grant_type",
    message: string
  ) {
    super(message);
  }
}

export type Grant = {
  id: string;
  clientName: string;
  /** Where the app receives its sign-in, e.g. "claude.ai". */
  redirectHost: string;
  createdAt: number;
  lastUsedAt: number;
};

/** PKCE (RFC 7636), S256: the challenge is the hash of the verifier. */
const pkceMatches = (verifier: string, challenge: string) =>
  /^[A-Za-z0-9._~-]{43,128}$/.test(verifier) &&
  sameHash(
    createHash("sha256").update(verifier).digest("base64url"),
    challenge
  );

// --- Authorization codes ---

/**
 * Records the user's approval and returns the one-time code the app trades
 * for tokens. Everything the token request must repeat is stored with it.
 */
export const createAuthorizationCode = async (
  userId: string,
  request: {
    client: OAuthClient;
    redirectUri: string;
    codeChallenge: string;
    resource: string | null;
  }
) => {
  const code = `np_ac_${randomToken(40)}`;
  await codes().doc(sha256(code)).create({
    userId,
    clientId: request.client.clientId,
    clientName: request.client.name,
    redirectUri: request.redirectUri,
    codeChallenge: request.codeChallenge,
    resource: request.resource,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  });
  // Codes that were never redeemed are removed the next time round.
  codes()
    .where("userId", "==", userId)
    .get()
    .then((snapshot) =>
      Promise.all(
        snapshot.docs
          .filter((doc) => doc.get("expiresAt").toMillis() < Date.now())
          .map((doc) => doc.ref.delete())
      )
    )
    .catch((error) => console.error("Cleaning up OAuth codes failed:", error));
  return code;
};

type TokenResponse = {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
};

/** Writes a new access and refresh token for a grant, in a transaction. */
const issueTokens = (
  batch: FirebaseFirestore.Transaction,
  grant: { id: string; userId: string; clientId: string; resource: string | null }
): TokenResponse => {
  const access = `np_at_${randomToken(40)}`;
  const refresh = `np_rt_${randomToken(48)}`;
  const shared = {
    grantId: grant.id,
    userId: grant.userId,
    clientId: grant.clientId,
    resource: grant.resource,
  };
  const now = Date.now();
  batch.set(tokens().doc(sha256(access)), {
    ...shared,
    kind: "access",
    expiresAt: new Date(now + ACCESS_TOKEN_TTL_MS),
  });
  batch.set(tokens().doc(sha256(refresh)), {
    ...shared,
    kind: "refresh",
    expiresAt: new Date(now + REFRESH_TOKEN_TTL_MS),
  });
  return {
    access_token: access,
    token_type: "Bearer",
    expires_in: ACCESS_TOKEN_TTL_MS / 1000,
    refresh_token: refresh,
    scope: SCOPE,
  };
};

/** Deletes a grant and every token issued under it. */
const deleteGrant = async (grantId: string) => {
  const issued = await tokens().where("grantId", "==", grantId).get();
  const batch = db().batch();
  issued.docs.forEach((doc) => batch.delete(doc.ref));
  batch.delete(grants().doc(grantId));
  await batch.commit();
};

/**
 * The authorization_code grant: trades a code for tokens. The code works
 * once, only for the client and redirect URI it was issued to, and only
 * with the PKCE verifier that matches its challenge. A code presented twice
 * means it leaked, so the tokens it produced are revoked.
 */
export const exchangeCode = async (request: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
  resource: string | null;
}): Promise<TokenResponse> => {
  const invalid = () =>
    new OAuthError("invalid_grant", "The authorization code is invalid or has expired.");
  if (!/^np_ac_[A-Za-z0-9]{40}$/.test(request.code)) throw invalid();
  const ref = codes().doc(sha256(request.code));

  const result = await db().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) return { error: invalid() };
    const stored = doc.data()!;
    if (stored.usedForGrant) return { replayedGrant: stored.usedForGrant as string };
    if (stored.expiresAt.toMillis() < Date.now()) {
      tx.delete(ref);
      return { error: invalid() };
    }
    if (
      stored.clientId !== request.clientId ||
      stored.redirectUri !== request.redirectUri ||
      !pkceMatches(request.codeVerifier, stored.codeChallenge)
    ) {
      // A wrong guess burns the code: it can't be tried again.
      tx.delete(ref);
      return { error: invalid() };
    }
    if (request.resource && stored.resource && request.resource !== stored.resource) {
      tx.delete(ref);
      return {
        error: new OAuthError("invalid_target", "resource doesn't match the authorization request."),
      };
    }

    const grant = grants().doc();
    const now = new Date();
    tx.set(grant, {
      userId: stored.userId,
      clientId: stored.clientId,
      clientName: stored.clientName,
      redirectHost: new URL(stored.redirectUri).host,
      resource: stored.resource,
      createdAt: now,
      lastUsedAt: now,
    });
    // Kept (until it expires) only to notice a second use.
    tx.update(ref, { usedForGrant: grant.id });
    return {
      tokens: issueTokens(tx, {
        id: grant.id,
        userId: stored.userId,
        clientId: stored.clientId,
        resource: stored.resource,
      }),
    };
  });

  if (result.replayedGrant) {
    await deleteGrant(result.replayedGrant);
    throw invalid();
  }
  if (result.error) throw result.error;
  await markClientUsed(request.clientId);
  return result.tokens!;
};

/**
 * The refresh_token grant. Refresh tokens rotate: each use returns a new
 * one and retires the old. A retired token turning up again means two
 * parties hold it, so the whole grant is revoked.
 */
export const refreshTokens = async (request: {
  refreshToken: string;
  clientId: string;
  resource: string | null;
}): Promise<TokenResponse> => {
  const invalid = () =>
    new OAuthError("invalid_grant", "The refresh token is invalid, expired or revoked.");
  if (!/^np_rt_[A-Za-z0-9]{48}$/.test(request.refreshToken)) throw invalid();
  const ref = tokens().doc(sha256(request.refreshToken));

  const result = await db().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const stored = doc.data();
    if (!stored || stored.kind !== "refresh" || stored.clientId !== request.clientId) {
      return { error: invalid() };
    }
    if (stored.usedAt) return { replayedGrant: stored.grantId as string };
    if (stored.expiresAt.toMillis() < Date.now()) {
      tx.delete(ref);
      return { error: invalid() };
    }
    if (request.resource && stored.resource && request.resource !== stored.resource) {
      return {
        error: new OAuthError("invalid_target", "resource doesn't match the original grant."),
      };
    }
    const grant = grants().doc(stored.grantId);
    if (!(await tx.get(grant)).exists) {
      tx.delete(ref);
      return { error: invalid() };
    }
    tx.update(ref, { usedAt: new Date() });
    tx.update(grant, { lastUsedAt: new Date() });
    return {
      grantId: stored.grantId as string,
      tokens: issueTokens(tx, {
        id: stored.grantId,
        userId: stored.userId,
        clientId: stored.clientId,
        resource: stored.resource,
      }),
    };
  });

  if (result.replayedGrant) {
    await deleteGrant(result.replayedGrant);
    throw invalid();
  }
  if (result.error) throw result.error;
  deleteExpiredTokens(result.grantId!).catch((error) =>
    console.error("Cleaning up OAuth tokens failed:", error)
  );
  return result.tokens!;
};

/** Removes a grant's tokens that can no longer be used. */
const deleteExpiredTokens = async (grantId: string) => {
  const issued = await tokens().where("grantId", "==", grantId).get();
  const now = Date.now();
  await Promise.all(
    issued.docs
      .filter((doc) => doc.get("expiresAt").toMillis() < now)
      .map((doc) => doc.ref.delete())
  );
};

// --- Using and revoking tokens ---

/** Who an access token acts for, or null if it isn't valid (any more). */
export const verifyAccessToken = async (token: string) => {
  if (!/^np_at_[A-Za-z0-9]{40}$/.test(token)) return null;
  const hash = sha256(token);
  const doc = await tokens().doc(hash).get();
  const stored = doc.data();
  if (
    !stored ||
    !sameHash(doc.id, hash) ||
    stored.kind !== "access" ||
    stored.expiresAt.toMillis() < Date.now()
  ) {
    return null;
  }
  return {
    userId: stored.userId as string,
    clientId: stored.clientId as string,
    resource: stored.resource as string | null,
    expiresAt: stored.expiresAt.toMillis() as number,
  };
};

/**
 * RFC 7009: the client hands a token back. Revoking a refresh token ends
 * the grant; revoking an access token removes just that token. Unknown
 * tokens are not an error.
 */
export const revokeToken = async (token: string, clientId: string) => {
  if (!/^np_(at|rt)_[A-Za-z0-9]{40,48}$/.test(token)) return;
  const doc = await tokens().doc(sha256(token)).get();
  if (!doc.exists || doc.get("clientId") !== clientId) return;
  if (doc.get("kind") === "refresh") await deleteGrant(doc.get("grantId"));
  else await doc.ref.delete();
};

// --- Connected apps (Settings) ---

export const listGrants = async (userId: string): Promise<Grant[]> => {
  const snapshot = await grants().where("userId", "==", userId).get();
  return snapshot.docs
    .map((doc) => ({
      id: doc.id,
      clientName: doc.get("clientName") as string,
      redirectHost: doc.get("redirectHost") as string,
      createdAt: doc.get("createdAt").toMillis() as number,
      lastUsedAt: doc.get("lastUsedAt").toMillis() as number,
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
};

/** Disconnects an app: its tokens stop working at once. */
export const revokeGrant = async (userId: string, grantId: string) => {
  const doc = await grants().doc(grantId).get();
  if (doc.exists && doc.get("userId") === userId) await deleteGrant(grantId);
};

/** Deletes every grant, token and unused code of deleted accounts. */
export const deleteOAuthOf = async (userIds: string[]) => {
  for (const userId of userIds) {
    const [userGrants, userCodes] = await Promise.all([
      grants().where("userId", "==", userId).get(),
      codes().where("userId", "==", userId).get(),
    ]);
    await Promise.all([
      ...userGrants.docs.map((doc) => deleteGrant(doc.id)),
      ...userCodes.docs.map((doc) => doc.ref.delete()),
    ]);
  }
};
