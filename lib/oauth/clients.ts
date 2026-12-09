import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { z } from "zod";
import { randomToken } from "@/lib/api-keys";
import { adminDb } from "@/lib/firebase-admin";
import { isAcceptableRedirectUri } from "@/lib/oauth/config";

// OAuth clients: the apps that ask to connect. A client is either
// registered dynamically (RFC 7591, stored in oauthClients/) or identified
// by a Client ID Metadata Document: an HTTPS URL, used as the client id,
// that serves the client's name and redirect URIs. All are public clients.

export type OAuthClient = {
  clientId: string;
  name: string;
  redirectUris: string[];
};

const clients = () => adminDb().collection("oauthClients");

const MAX_NAME = 80;
/** Printable text only, so a name can't be dressed up with control characters. */
const cleanName = (name: unknown) =>
  typeof name === "string"
    ? name.replace(/[^\P{C}]/gu, "").trim().slice(0, MAX_NAME)
    : "";

// --- Dynamic client registration ---

export const registrationSchema = z.object({
  redirect_uris: z
    .array(z.string().max(2000))
    .min(1)
    .max(10)
    .refine((uris) => uris.every(isAcceptableRedirectUri), {
      message:
        "Each redirect URI must use https, or http on localhost, 127.0.0.1 or [::1], and have no fragment.",
    }),
  client_name: z.string().max(200).optional(),
  token_endpoint_auth_method: z.string().optional(),
  grant_types: z.array(z.string()).optional(),
  response_types: z.array(z.string()).optional(),
});

/** Stores a new client and returns it. Also tidies up abandoned ones. */
export const registerClient = async (
  metadata: z.infer<typeof registrationSchema>
) => {
  const client: OAuthClient = {
    clientId: `npc_${randomToken(24)}`,
    name: cleanName(metadata.client_name) || "Unnamed app",
    redirectUris: metadata.redirect_uris,
  };
  const createdAt = new Date();
  await clients().doc(client.clientId).create({ ...client, createdAt, used: false });
  deleteAbandonedClients().catch((error) =>
    console.error("Cleaning up OAuth clients failed:", error)
  );
  return { ...client, createdAt };
};

/**
 * Registrations nobody ever approved pile up (some apps register again on
 * every connection), so each new one removes a few that are a week old and
 * were never used to connect.
 */
const deleteAbandonedClients = async () => {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const old = await clients().where("createdAt", "<", cutoff).limit(50).get();
  await Promise.all(
    old.docs.filter((doc) => !doc.get("used")).map((doc) => doc.ref.delete())
  );
};

/** Keeps a client that someone has connected with. */
export const markClientUsed = async (clientId: string) => {
  if (isMetadataUrl(clientId)) return;
  await clients().doc(clientId).update({ used: true }).catch(() => {});
};

// --- Client ID Metadata Documents ---

const isMetadataUrl = (clientId: string) => clientId.startsWith("https://");

const metadataDocument = z.object({
  client_id: z.string(),
  client_name: z.string().optional(),
  redirect_uris: z.array(z.string()).min(1).max(20),
});

const PRIVATE_V4 = [
  /^0\./, /^10\./, /^127\./, /^169\.254\./, /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^(22[4-9]|2[3-5]\d)\./,
];
const isPrivateAddress = (address: string) =>
  isIP(address) === 4
    ? PRIVATE_V4.some((range) => range.test(address))
    : /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(address);

/**
 * Fetching a URL a stranger chose is a way to make the server call things
 * it shouldn't (SSRF). So: HTTPS only, a real hostname with a path, nothing
 * that resolves to a private address, no redirects, a short timeout and a
 * small body.
 */
const fetchMetadata = async (url: URL) => {
  if (
    url.protocol !== "https:" ||
    url.pathname === "/" ||
    url.hash ||
    url.username ||
    url.password ||
    url.port ||
    isIP(url.hostname.replace(/^\[|\]$/g, "")) ||
    !url.hostname.includes(".") ||
    /(^|\.)(localhost|local|internal)$/i.test(url.hostname)
  ) {
    throw new Error("Not an allowed client metadata URL.");
  }
  const addresses = await lookup(url.hostname, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("The client metadata host isn't public.");
  }

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`Client metadata answered ${response.status}.`);
  const text = await response.text();
  if (text.length > 64 * 1024) throw new Error("Client metadata is too large.");
  return JSON.parse(text) as unknown;
};

// Documents are kept for a few minutes so one sign-in (authorize, consent,
// token) doesn't fetch the same URL three times.
const cache = new Map<string, { client: OAuthClient; expires: number }>();

const clientFromMetadata = async (clientId: string): Promise<OAuthClient | null> => {
  const cached = cache.get(clientId);
  if (cached && cached.expires > Date.now()) return cached.client;
  try {
    const url = new URL(clientId);
    const document = metadataDocument.parse(await fetchMetadata(url));
    // The document must name itself: the URL is the identity.
    if (document.client_id !== clientId) return null;
    const client: OAuthClient = {
      clientId,
      name: cleanName(document.client_name) || url.hostname,
      redirectUris: document.redirect_uris.filter(isAcceptableRedirectUri),
    };
    if (client.redirectUris.length === 0) return null;
    if (cache.size > 200) cache.clear();
    cache.set(clientId, { client, expires: Date.now() + 5 * 60 * 1000 });
    return client;
  } catch (error) {
    console.error("Client metadata document rejected:", (error as Error).message);
    return null;
  }
};

/** The client with this id, or null if it isn't registered or can't be read. */
export const getClient = async (clientId: unknown): Promise<OAuthClient | null> => {
  if (typeof clientId !== "string" || !clientId || clientId.length > 500) return null;
  if (isMetadataUrl(clientId)) return clientFromMetadata(clientId);
  if (!/^npc_[A-Za-z0-9]{24}$/.test(clientId)) return null;
  const doc = await clients().doc(clientId).get();
  return doc.exists
    ? {
        clientId,
        name: doc.get("name"),
        redirectUris: doc.get("redirectUris"),
      }
    : null;
};
