import { bearerToken } from "@/lib/api/http";
import { looksLikeApiKey, verifyApiKey } from "@/lib/api-keys";
import { mcpHandler } from "@/lib/mcp/server";
import { matchResource, SCOPE } from "@/lib/oauth/config";
import { CORS, preflight } from "@/lib/oauth/http";
import { verifyAccessToken } from "@/lib/oauth/tokens";
import { appOrigin, requestOrigin, subdomainOf } from "@/lib/origin";

export const maxDuration = 60;

/**
 * The MCP server, over Streamable HTTP. Reached at <app>/api/mcp, and at
 * mcp.<domain> and mcp.<domain>/mcp (rewritten here by proxy.ts).
 *
 * Every request must carry a Bearer token, which is one of:
 *  - an API key from Settings > API keys (for clients that send headers), or
 *  - an OAuth access token issued to an app the user approved.
 * Without one the answer is a 401 whose WWW-Authenticate header points to
 * the protected resource metadata, which is how a client such as Claude
 * finds out where to sign the user in.
 */
async function handle(req: Request) {
  const app = appOrigin(req);
  const origin = requestOrigin(req);
  const onMcpHost = subdomainOf(new URL(origin).host) === "mcp";
  // The URL the client connected to: what its token must have been issued for.
  const path = onMcpHost
    ? req.headers.get("x-notepal-mcp-path") === "/mcp"
      ? "/mcp"
      : ""
    : "/api/mcp";
  const metadataUrl = `${origin}/.well-known/oauth-protected-resource${path}`;

  const unauthorized = (error?: string, description?: string) =>
    Response.json(
      {
        jsonrpc: "2.0",
        error: { code: -32001, message: description ?? "Authentication required." },
        id: null,
      },
      {
        status: 401,
        headers: {
          ...CORS,
          "WWW-Authenticate": [
            `Bearer resource_metadata="${metadataUrl}"`,
            `scope="${SCOPE}"`,
            ...(error ? [`error="${error}"`, `error_description="${description}"`] : []),
          ].join(", "),
        },
      }
    );

  const token = bearerToken(req);
  if (!token) return unauthorized();

  let userId: string;
  let clientId: string;
  let expiresAt: number | undefined;
  if (looksLikeApiKey(token)) {
    const key = await verifyApiKey(token);
    if (!key) return unauthorized("invalid_token", "This API key isn't valid.");
    userId = key.userId;
    clientId = `api-key:${key.keyId}`;
  } else {
    const access = await verifyAccessToken(token);
    // A token is only good for the MCP server it was issued for (RFC 8707).
    if (!access || (access.resource && !matchResource(app, access.resource))) {
      return unauthorized("invalid_token", "The access token is invalid or has expired.");
    }
    userId = access.userId;
    clientId = access.clientId;
    expiresAt = Math.floor(access.expiresAt / 1000);
  }

  const response = await mcpHandler.fetch(req, {
    authInfo: {
      token,
      clientId,
      scopes: [SCOPE],
      expiresAt,
      extra: { userId, app },
    },
  });
  for (const [name, value] of Object.entries(CORS)) {
    response.headers.set(name, value);
  }
  return response;
}

export { handle as GET, handle as POST, handle as DELETE };
export const OPTIONS = preflight;
