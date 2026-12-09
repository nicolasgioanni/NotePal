import { matchResource, protectedResourceMetadata } from "@/lib/oauth/config";
import { metadataJson, preflight } from "@/lib/oauth/http";
import { appOrigin, requestOrigin, subdomainOf } from "@/lib/origin";

/**
 * OAuth 2.0 Protected Resource Metadata (RFC 9728): tells an MCP client
 * which authorization server issues tokens for the MCP server. The MCP
 * endpoint's 401 points here.
 *
 * `resource` has to equal the URL the client is connecting to, so it
 * depends on where this was asked: on the app's domain it is
 * <app>/api/mcp, and on mcp.<domain> it is that origin, with /mcp when the
 * well-known path ends in /mcp.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const app = appOrigin(req);
  const suffix = ((await params).path ?? []).join("/");
  const onMcpHost = subdomainOf(new URL(requestOrigin(req)).host) === "mcp";

  const resource = onMcpHost
    ? matchResource(app, `${requestOrigin(req)}/${suffix}`)
    : suffix === "" || suffix === "api/mcp"
      ? `${app}/api/mcp`
      : null;
  if (!resource) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return metadataJson(protectedResourceMetadata(app, resource));
}

export const OPTIONS = preflight;
