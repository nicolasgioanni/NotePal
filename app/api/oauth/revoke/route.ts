import { oauthError, oauthJson, preflight } from "@/lib/oauth/http";
import { OAuthError, revokeToken } from "@/lib/oauth/tokens";

/**
 * Token revocation (RFC 7009): an app gives a token back, for example when
 * the user disconnects it on the app's side. Revoking a refresh token ends
 * the connection. Answers 200 whether or not the token existed, as the
 * standard asks, so the endpoint can't be used to test tokens.
 */
export async function POST(req: Request) {
  try {
    if (!req.headers.get("content-type")?.includes("application/x-www-form-urlencoded")) {
      throw new OAuthError("invalid_request", "Send the request as application/x-www-form-urlencoded.");
    }
    const form = new URLSearchParams(await req.text());
    const token = form.get("token");
    const clientId = form.get("client_id");
    if (!token || !clientId) {
      throw new OAuthError("invalid_request", "token and client_id are required.");
    }
    await revokeToken(token, clientId);
    return oauthJson({});
  } catch (error) {
    return oauthError(error);
  }
}

export const OPTIONS = preflight;
