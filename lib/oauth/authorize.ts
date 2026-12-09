import "server-only";

import { getClient, type OAuthClient } from "@/lib/oauth/clients";
import { matchResource, redirectUriMatches } from "@/lib/oauth/config";

// The authorization request: what an app sends the user's browser to
// /oauth/authorize with. It is parsed the same way twice, once to show the
// consent page and again when the user answers, so nothing the browser
// holds in between is trusted.

export type AuthorizeRequest = {
  client: OAuthClient;
  redirectUri: string;
  state: string | null;
  codeChallenge: string;
  /** The MCP server URL the token is for, if the app named one. */
  resource: string | null;
};

export type ParsedAuthorize =
  | { ok: true; request: AuthorizeRequest }
  /** Can't be sent back to the app (it isn't known to be the app): show it. */
  | { ok: false; message: string }
  /** The app is known, so it is told what was wrong with its request. */
  | { ok: false; redirect: string };

/** The app's redirect URI with the answer's parameters added. */
export const redirectWith = (
  redirectUri: string,
  issuer: string,
  params: Record<string, string | null>
) => {
  const url = new URL(redirectUri);
  for (const [name, value] of Object.entries(params)) {
    if (value !== null) url.searchParams.set(name, value);
  }
  // RFC 9207: says which authorization server answered.
  url.searchParams.set("iss", issuer);
  return url.href;
};

export async function parseAuthorizeRequest(
  params: Record<string, string | string[] | undefined>,
  app: string
): Promise<ParsedAuthorize> {
  // A parameter given twice is ambiguous (which one would be checked, and
  // which one used?), so the request is refused.
  if (Object.values(params).some(Array.isArray)) {
    return { ok: false, message: "This request has a parameter more than once." };
  }
  const get = (name: string) => (params[name] as string | undefined) ?? "";

  // First, who is asking and where the answer goes. Until both check out,
  // nothing is sent anywhere: an unknown redirect URI could be an attacker's.
  const client = await getClient(get("client_id"));
  if (!client) {
    return { ok: false, message: "This app isn't registered with NotePal (unknown client_id)." };
  }
  const redirectUri = get("redirect_uri");
  if (!redirectUri || !redirectUriMatches(client.redirectUris, redirectUri)) {
    return {
      ok: false,
      message: "This app asked to be sent to an address it didn't register (redirect_uri mismatch).",
    };
  }

  const state = get("state") || null;
  const fail = (error: string, description: string): ParsedAuthorize => ({
    ok: false,
    redirect: redirectWith(redirectUri, app, {
      error,
      error_description: description,
      state,
    }),
  });

  if (get("response_type") !== "code") {
    return fail("unsupported_response_type", "response_type must be code.");
  }
  // PKCE is required, and only with SHA-256.
  const codeChallenge = get("code_challenge");
  if (!/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) {
    return fail("invalid_request", "code_challenge is required (PKCE).");
  }
  if (get("code_challenge_method") !== "S256") {
    return fail("invalid_request", "code_challenge_method must be S256.");
  }
  const requested = get("resource");
  const resource = requested ? matchResource(app, requested) : null;
  if (requested && !resource) {
    return fail("invalid_target", "resource isn't this MCP server.");
  }

  return { ok: true, request: { client, redirectUri, state, codeChallenge, resource } };
}
