import { authorizationServerMetadata } from "@/lib/oauth/config";
import { metadataJson, preflight } from "@/lib/oauth/http";
import { appOrigin } from "@/lib/origin";

/**
 * OAuth 2.0 Authorization Server Metadata (RFC 8414): where an MCP client
 * learns the endpoints to sign a user in. The issuer is the app's origin,
 * so this lives at the root of the domain. (A path after it is ignored:
 * some clients append the MCP server's path.)
 */
export const GET = (req: Request) =>
  metadataJson(authorizationServerMetadata(appOrigin(req)));

export const OPTIONS = preflight;
