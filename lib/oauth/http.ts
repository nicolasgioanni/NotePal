import "server-only";

import { OAuthError } from "@/lib/oauth/tokens";

// Shared by the OAuth endpoints and the MCP endpoint.

/**
 * CORS for the MCP endpoint and the OAuth endpoints that apps call
 * directly (metadata, registration, token, revocation), so that MCP clients
 * running in a browser can use them. Any origin is allowed because none of
 * them reads cookies: a request is authorized only by the token or code it
 * carries. The consent page, which does use the session, has no CORS.
 */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Mcp-Method, Mcp-Name, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

export const preflight = () => new Response(null, { status: 204, headers: CORS });

/** A JSON response that must never be cached (it may hold tokens). */
export const oauthJson = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { ...CORS, "Cache-Control": "no-store", Pragma: "no-cache" },
  });

/** An error in the shape RFC 6749 section 5.2 defines. */
export const oauthError = (error: unknown) => {
  if (error instanceof OAuthError) {
    return oauthJson(
      { error: error.code, error_description: error.message },
      error.code === "invalid_client" ? 401 : 400
    );
  }
  console.error("OAuth endpoint error:", error);
  return oauthJson(
    { error: "server_error", error_description: "Something went wrong." },
    500
  );
};

/** Public metadata: cacheable for a little while. */
export const metadataJson = (body: unknown) =>
  Response.json(body, {
    headers: { ...CORS, "Cache-Control": "public, max-age=300" },
  });
