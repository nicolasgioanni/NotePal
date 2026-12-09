import { subdomainOrigin } from "@/lib/origin";

// The OAuth 2.1 authorization server that lets MCP clients (Claude, the MCP
// Inspector, ...) connect to a user's NotePal by URL. It follows the MCP
// authorization specification (2026-07-28): authorization code with PKCE
// (S256 only), public clients registered dynamically (RFC 7591) or
// identified by a Client ID Metadata Document, resource indicators
// (RFC 8707), rotating refresh tokens, and metadata documents for discovery
// (RFC 8414, RFC 9728). Nothing here imports server-only code.

/** The one scope: read and change the user's notes, decks and quizzes. */
export const SCOPE = "notes";

export const CODE_TTL_MS = 2 * 60 * 1000;
export const ACCESS_TOKEN_TTL_MS = 60 * 60 * 1000;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const ENDPOINTS = {
  authorize: "/oauth/authorize",
  token: "/api/oauth/token",
  register: "/api/oauth/register",
  revoke: "/api/oauth/revoke",
} as const;

const normalize = (uri: string) => {
  try {
    const url = new URL(uri);
    if (url.hash || url.search) return null;
    return (url.origin + url.pathname).replace(/\/+$/, "");
  } catch {
    return null;
  }
};

/**
 * The URLs that identify this deployment's MCP server (its "resource
 * identifiers"): the endpoint on the app's own domain, and the two forms of
 * the mcp.<domain> address.
 */
export const mcpResources = (app: string) => {
  const mcp = subdomainOrigin(app, "mcp");
  return [`${app}/api/mcp`, mcp, `${mcp}/mcp`];
};

/** `resource` as one of this server's identifiers, or null if it isn't one. */
export const matchResource = (app: string, resource: string) => {
  const wanted = normalize(resource);
  return mcpResources(app).find((known) => known === wanted) ?? null;
};

const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];

export const isLoopback = (uri: string) => {
  try {
    return LOOPBACK.includes(new URL(uri).hostname);
  } catch {
    return false;
  }
};

/**
 * Whether a client may register this redirect URI at all: HTTPS, or HTTP on
 * the loopback interface (a native app listening on the user's own machine).
 * No other schemes, no fragments, no credentials.
 */
export const isAcceptableRedirectUri = (uri: string) => {
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (uri.length > 2000 || url.hash || url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && LOOPBACK.includes(url.hostname);
};

/**
 * Whether `requested` is one of the client's registered redirect URIs. The
 * comparison is exact, with the one exception RFC 8252 section 7.3 asks
 * for: a loopback redirect matches on any port, because native apps listen
 * on a port the system picks.
 */
export const redirectUriMatches = (registered: string[], requested: string) => {
  if (!isAcceptableRedirectUri(requested)) return false;
  if (registered.includes(requested)) return true;
  if (!isLoopback(requested)) return false;
  const withoutPort = (uri: string) => {
    const url = new URL(uri);
    url.port = "";
    return url.href;
  };
  return registered.some(
    (uri) => isLoopback(uri) && withoutPort(uri) === withoutPort(requested)
  );
};

/** RFC 8414 authorization server metadata. `issuer` is the app's origin. */
export const authorizationServerMetadata = (app: string) => ({
  issuer: app,
  authorization_endpoint: app + ENDPOINTS.authorize,
  token_endpoint: app + ENDPOINTS.token,
  registration_endpoint: app + ENDPOINTS.register,
  revocation_endpoint: app + ENDPOINTS.revoke,
  scopes_supported: [SCOPE],
  response_types_supported: ["code"],
  response_modes_supported: ["query"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  // Clients are public: they prove themselves with PKCE, not a secret.
  token_endpoint_auth_methods_supported: ["none"],
  revocation_endpoint_auth_methods_supported: ["none"],
  code_challenge_methods_supported: ["S256"],
  client_id_metadata_document_supported: true,
  authorization_response_iss_parameter_supported: true,
  service_documentation: `${app}/docs/mcp`,
});

/** RFC 9728 protected resource metadata for one of the MCP server's URLs. */
export const protectedResourceMetadata = (app: string, resource: string) => ({
  resource,
  authorization_servers: [app],
  scopes_supported: [SCOPE],
  bearer_methods_supported: ["header"],
  resource_name: "NotePal",
  resource_documentation: `${app}/docs/mcp`,
});
