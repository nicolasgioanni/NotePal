import { getClient } from "@/lib/oauth/clients";
import { matchResource } from "@/lib/oauth/config";
import { oauthError, oauthJson, preflight } from "@/lib/oauth/http";
import { exchangeCode, OAuthError, refreshTokens } from "@/lib/oauth/tokens";
import { appOrigin } from "@/lib/origin";
import { limitBy } from "@/lib/ratelimit";

/**
 * The OAuth token endpoint (RFC 6749 section 3.2): trades an authorization
 * code for tokens, and a refresh token for new ones. Takes a form-encoded
 * body, as the standard requires. Clients are public, so there is no client
 * secret to check: a code is protected by PKCE and a refresh token by
 * rotation.
 */
export async function POST(req: Request) {
  try {
    if (!req.headers.get("content-type")?.includes("application/x-www-form-urlencoded")) {
      throw new OAuthError("invalid_request", "Send the request as application/x-www-form-urlencoded.");
    }
    const form = new URLSearchParams(await req.text());
    const field = (name: string) => {
      const values = form.getAll(name);
      // A parameter given twice is ambiguous, so it is refused.
      if (values.length > 1) {
        throw new OAuthError("invalid_request", `${name} was sent more than once.`);
      }
      return values[0] ?? "";
    };

    const clientId = field("client_id");
    const client = await getClient(clientId);
    if (!client) throw new OAuthError("invalid_client", "Unknown client_id.");

    // Guessing codes or tokens is hopeless (they are 240+ bits), but there
    // is no reason to let one client hammer the endpoint either.
    const limit = await limitBy("oauthToken", clientId);
    if (limit && !limit.success) {
      return oauthJson(
        { error: "too_many_requests", error_description: "Too many token requests. Try again shortly." },
        429
      );
    }

    // The resource the token is for (RFC 8707), if the client names one.
    const requested = field("resource");
    const resource = requested ? matchResource(appOrigin(req), requested) : null;
    if (requested && !resource) {
      throw new OAuthError("invalid_target", "resource isn't this MCP server.");
    }

    const grantType = field("grant_type");
    if (grantType === "authorization_code") {
      return oauthJson(
        await exchangeCode({
          code: field("code"),
          clientId,
          redirectUri: field("redirect_uri"),
          codeVerifier: field("code_verifier"),
          resource,
        })
      );
    }
    if (grantType === "refresh_token") {
      return oauthJson(
        await refreshTokens({
          refreshToken: field("refresh_token"),
          clientId,
          resource,
        })
      );
    }
    throw new OAuthError(
      "unsupported_grant_type",
      "grant_type must be authorization_code or refresh_token."
    );
  } catch (error) {
    return oauthError(error);
  }
}

export const OPTIONS = preflight;
