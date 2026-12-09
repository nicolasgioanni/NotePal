import { registerClient, registrationSchema } from "@/lib/oauth/clients";
import { oauthJson, preflight } from "@/lib/oauth/http";
import { rateLimit } from "@/lib/ratelimit";

/**
 * Dynamic Client Registration (RFC 7591): an app that wants to connect
 * introduces itself with a name and the redirect URIs it will use, and gets
 * a client id. Open to anyone, as the protocol intends, so a registration
 * grants nothing by itself: the user still has to approve the app by name
 * on the consent page, and its redirect URIs are fixed from here on.
 *
 * Clients are public (no secret): they authenticate with PKCE.
 */
export async function POST(req: Request) {
  const limited = await rateLimit("oauthRegister", req.headers);
  if (limited) {
    return oauthJson(
      { error: "too_many_requests", error_description: "Too many registrations. Try again later." },
      429
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return oauthJson(
      {
        error:
          issue.path[0] === "redirect_uris"
            ? "invalid_redirect_uri"
            : "invalid_client_metadata",
        error_description: issue.message,
      },
      400
    );
  }
  const requested = parsed.data;
  if (
    requested.token_endpoint_auth_method &&
    requested.token_endpoint_auth_method !== "none"
  ) {
    return oauthJson(
      {
        error: "invalid_client_metadata",
        error_description: 'Only public clients are supported: token_endpoint_auth_method must be "none".',
      },
      400
    );
  }

  const client = await registerClient(requested);
  return oauthJson(
    {
      client_id: client.clientId,
      client_id_issued_at: Math.floor(client.createdAt.getTime() / 1000),
      client_name: client.name,
      redirect_uris: client.redirectUris,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    },
    201
  );
}

export const OPTIONS = preflight;
