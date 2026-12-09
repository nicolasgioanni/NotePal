import type { Metadata } from "next";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "How sign-in works" };

export default async function Authorization() {
  const { app, mcp } = docsUrls();

  return (
    <DocPage
      href="/docs/mcp/authorization"
      title="How sign-in works"
      lead="For people building an MCP client: how the server's OAuth sign-in is discovered and what it requires. It follows the MCP authorization specification."
    >
      <H2>Discovery</H2>
      <p>
        A request without a token gets a 401 whose{" "}
        <code>WWW-Authenticate</code> header points to the protected resource
        metadata:
      </p>
      <Code lang="http">{`HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer resource_metadata="${app}/.well-known/oauth-protected-resource/api/mcp", scope="notes"`}</Code>
      <p>
        That document names the authorization server, whose own metadata is at{" "}
        <a href={`${app}/.well-known/oauth-authorization-server`}>
          <code>/.well-known/oauth-authorization-server</code>
        </a>
        . It lists the authorization, token, registration and revocation
        endpoints.
      </p>

      <H2>Registering a client</H2>
      <p>Clients are public: there is no client secret. A client either:</p>
      <ul>
        <li>
          uses an HTTPS URL as its <code>client_id</code>, serving a Client ID
          Metadata Document with its name and redirect URIs, or
        </li>
        <li>
          registers with Dynamic Client Registration at the{" "}
          <code>registration_endpoint</code>.
        </li>
      </ul>
      <p>
        Redirect URIs must be <code>https</code>, or <code>http</code> on{" "}
        <code>localhost</code> or <code>127.0.0.1</code>. A redirect URI in a
        request must match a registered one exactly, except that a loopback
        address matches on any port.
      </p>

      <H2>Authorization request</H2>
      <p>
        Authorization code flow with PKCE is required, with{" "}
        <code>code_challenge_method=S256</code>. The <code>resource</code>{" "}
        parameter must be the server&apos;s address:
      </p>
      <Code lang="text">{mcp}</Code>
      <p>
        The user sees a consent page naming the client and the host they will
        be sent back to, and chooses Allow or Deny. The response carries{" "}
        <code>code</code>, your <code>state</code>, and <code>iss</code>.
      </p>

      <H2>Tokens</H2>
      <ul>
        <li>
          The token endpoint takes{" "}
          <code>application/x-www-form-urlencoded</code>.
        </li>
        <li>An authorization code works once and expires after 2 minutes.</li>
        <li>Access tokens last an hour.</li>
        <li>
          Refresh tokens last 30 days and rotate: each use returns a new one.
          Using an old one again ends the connection.
        </li>
        <li>
          A token that is no longer valid gets <code>invalid_grant</code> from
          the token endpoint and a 401 from the server.
        </li>
        <li>
          The revocation endpoint (RFC 7009) takes a <code>token</code> and
          the <code>client_id</code>.
        </li>
      </ul>
    </DocPage>
  );
}
