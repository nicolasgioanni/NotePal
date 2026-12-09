// The app is served from one domain, with `docs.` and `mcp.` in front of it
// for the docs site and the MCP server (see proxy.ts). These work out the
// app's own origin from a request to any of the three.

const SUBDOMAINS = ["docs.", "mcp."] as const;

/** "docs" or "mcp" when the host is that subdomain, else null. */
export const subdomainOf = (host: string | null | undefined) => {
  const found = SUBDOMAINS.find((prefix) => host?.toLowerCase().startsWith(prefix));
  return found ? (found.slice(0, -1) as "docs" | "mcp") : null;
};

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|[^:]+\.localhost)(:\d+)?$/;

/** The origin a request was made to, e.g. "https://docs.mynotepal.ai". */
export const originOf = (headers: Headers, fallbackHost = "localhost:3000") => {
  const host = (
    headers.get("x-forwarded-host") ??
    headers.get("host") ??
    fallbackHost
  ).toLowerCase();
  const protocol =
    headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
    (LOCAL.test(host) ? "http" : "https");
  return `${protocol}://${host}`;
};

/** The same origin without a leading "docs." or "mcp.". */
const withoutSubdomain = (origin: string) => {
  const [protocol, host] = origin.split("://");
  const prefix = SUBDOMAINS.find((item) => host.startsWith(item));
  return `${protocol}://${prefix ? host.slice(prefix.length) : host}`;
};

/**
 * The origin of the app itself: APP_URL if set, otherwise the request's
 * origin without a leading "docs." or "mcp.".
 */
export const appOriginOf = (headers: Headers, fallbackHost?: string) =>
  process.env.APP_URL
    ? process.env.APP_URL.replace(/\/+$/, "")
    : withoutSubdomain(originOf(headers, fallbackHost));

export const requestOrigin = (req: Request) =>
  originOf(req.headers, new URL(req.url).host);

export const appOrigin = (req: Request) =>
  appOriginOf(req.headers, new URL(req.url).host);

/** The origin of a subdomain of the app, e.g. "https://mcp.mynotepal.ai". */
export const subdomainOrigin = (app: string, subdomain: "docs" | "mcp") => {
  const [protocol, host] = app.split("://");
  return `${protocol}://${subdomain}.${host.replace(/^www\./, "")}`;
};
