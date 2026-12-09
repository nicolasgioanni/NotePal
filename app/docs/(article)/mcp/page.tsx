import type { Metadata } from "next";
import { Callout, Card, Cards } from "@/app/docs/_components/blocks";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "MCP overview" };

export default async function McpOverview() {
  const { app, mcp } = docsUrls();

  return (
    <DocPage
      href="/docs/mcp"
      title="Overview"
      lead="NotePal has a remote Model Context Protocol server. Connect it to Claude, Cursor or another MCP client and that assistant can work with your notes."
    >
      <H2>What it does</H2>
      <p>
        Once connected, the assistant can search and read your notes,
        flashcard decks and quizzes, create or edit them when you ask, and
        organize them: make folders, move, rename, set an icon, favorite and
        delete. It uses the same tools NotePal AI uses inside the app.
      </p>
      <Callout>
        Deleting through MCP moves an item to the trash, where you can restore
        it in the app for 30 days. Using MCP doesn&apos;t count as AI usage.
      </Callout>

      <H2>Server address</H2>
      <p>The server speaks Streamable HTTP at:</p>
      <Code lang="text">{mcp}</Code>

      <H2>Two ways to sign in</H2>
      <p>Use whichever your client supports.</p>
      <ul>
        <li>
          <strong>Sign in with NotePal (OAuth).</strong> You give the client
          only the address. It opens NotePal in your browser, you choose{" "}
          <strong>Allow</strong>, and the client gets its own access that you
          can take away later. Claude connects this way.
        </li>
        <li>
          <strong>An API key.</strong> For clients that let you set request
          headers. Create a key in{" "}
          <a href={`${app}/dashboard?settings=api-keys`}>
            Settings &gt; API keys
          </a>{" "}
          and send it as <code>Authorization: Bearer np_live_...</code>.
        </li>
      </ul>

      <H2>Next steps</H2>
      <Cards>
        <Card
          href="/docs/mcp/clients"
          title="Connect a client"
        >
          Claude, Cursor, VS Code, Codex, the MCP Inspector, and anything
          else that speaks MCP.
        </Card>
        <Card
          href="/docs/mcp/tools"
          title="Tools and limits"
        >
          What a connected assistant can do, with prompts to try.
        </Card>
      </Cards>

      <H2>Disconnecting</H2>
      <p>
        <a href={`${app}/dashboard?settings=apps`}>
          Settings &gt; Connected apps
        </a>{" "}
        lists every app you connected by signing in.{" "}
        <strong>Disconnect</strong> ends that
        app&apos;s access at once. For a client that uses an API key, revoke
        the key.
      </p>
    </DocPage>
  );
}
