import type { Metadata } from "next";
import { Callout, Card, Cards, Details, Step, Steps } from "@/app/docs/_components/blocks";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "Connect a client" };

export default async function OtherClients() {
  const { app, mcp } = docsUrls();
  const settings = (
    <a href={`${app}/dashboard?settings=api-keys`}>Settings &gt; API keys</a>
  );

  return (
    <DocPage
      href="/docs/mcp/clients"
      title="Connect a client"
      lead="Set up Claude, Cursor, VS Code, Codex or any other MCP client. Each needs the server address, and either a sign-in in your browser or an API key."
    >
      <p>The server address is the same for every client:</p>
      <Code lang="text">{mcp}</Code>
      <Cards>
        <Card
          href="#claude"
          title="Claude"
        >
          A custom connector on the web, desktop and mobile.
        </Card>
        <Card
          href="#claude-code"
          title="Claude Code"
        >
          One command, then a sign-in.
        </Card>
        <Card
          href="#cursor"
          title="Cursor"
        >
          A file in your project or home folder, with an API key.
        </Card>
        <Card
          href="#vs-code-github-copilot"
          title="VS Code (GitHub Copilot)"
        >
          A file in your workspace, then a sign-in.
        </Card>
        <Card
          href="#codex"
          title="Codex"
        >
          Two lines of config and a login command.
        </Card>
        <Card
          href="#mcp-inspector"
          title="MCP Inspector"
        >
          List and call the tools without an assistant.
        </Card>
        <Card
          href="#other-mcp-clients"
          title="Other MCP clients"
        >
          Anything that speaks Streamable HTTP, or only STDIO.
        </Card>
      </Cards>

      <H2>Claude</H2>
      <Steps>
        <Step>
          In Claude, open <strong>Settings &gt; Connectors</strong> and choose{" "}
          <strong>Add custom connector</strong>.
        </Step>
        <Step>
          Name it <code>NotePal</code> and paste the server address above as
          the URL. Leave the advanced settings empty, then choose{" "}
          <strong>Add</strong>.
        </Step>
        <Step>
          Choose <strong>Connect</strong> on the new connector. NotePal opens
          in your browser. Sign in if asked.
        </Step>
        <Step>
          A page headed{" "}
          <strong>Claude wants to access your NotePal notes</strong> lists what
          Claude will be able to do and shows that you will be sent back to{" "}
          <code>claude.ai</code>. Choose <strong>Allow</strong>.
        </Step>
        <Step>
          Back in Claude, turn the connector on in a chat (the tools menu) and
          ask something like &ldquo;What do my NotePal notes say about
          photosynthesis?&rdquo;
        </Step>
      </Steps>
      <p>
        A connector added on the web is also available in Claude&apos;s desktop
        and mobile apps.
      </p>
      <Details title="Team and Enterprise plans">
        <p>
          An owner adds the connector for the organization, and each member
          connects their own NotePal account.
        </p>
      </Details>

      <H2>Claude Code</H2>
      <Steps>
        <Step>
          <p>Add the server:</p>
          <Code>{`claude mcp add --transport http notepal ${mcp}`}</Code>
        </Step>
        <Step>
          Run <code>/mcp</code> in Claude Code, choose <code>notepal</code>{" "}
          and sign in.
        </Step>
      </Steps>
      <Details title="Use an API key instead of signing in">
        <p>Pass the key as a header, and skip the sign-in:</p>
        <Code>{`claude mcp add --transport http notepal ${mcp} \\
  --header "Authorization: Bearer $NOTEPAL_API_KEY"`}</Code>
      </Details>
      <Details title="Choose where the server is available">
        <p>
          Add <code>--scope</code>: <code>local</code> (the default) is only
          you in this project, <code>project</code> shares it through a{" "}
          <code>.mcp.json</code> file, and <code>user</code> is you in every
          project.
        </p>
      </Details>

      <H2>Cursor</H2>
      <Steps>
        <Step>Create an API key in {settings}.</Step>
        <Step>
          <p>
            Create <code>.cursor/mcp.json</code> in your project and put your
            key in place of <code>np_live_YOUR_KEY</code>:
          </p>
          <Code
            lang="json"
            title=".cursor/mcp.json"
          >{`{
  "mcpServers": {
    "notepal": {
      "url": "${mcp}",
      "headers": {
        "Authorization": "Bearer np_live_YOUR_KEY"
      }
    }
  }
}`}</Code>
        </Step>
        <Step>
          In Cursor, open the MCP settings and check that{" "}
          <code>notepal</code> is turned on and lists its tools.
        </Step>
      </Steps>
      <Details title="Use it in every project">
        <p>
          Put the same configuration in <code>~/.cursor/mcp.json</code>.
        </p>
      </Details>
      <Callout>
        Cursor uses an API key here, not the browser sign-in: NotePal&apos;s
        sign-in only sends its answer to an <code>https</code> address or to{" "}
        <code>localhost</code>.
      </Callout>

      <H2>VS Code (GitHub Copilot)</H2>
      <Steps>
        <Step>
          <p>
            Create <code>.vscode/mcp.json</code> in your workspace:
          </p>
          <Code
            lang="json"
            title=".vscode/mcp.json"
          >{`{
  "servers": {
    "notepal": {
      "type": "http",
      "url": "${mcp}"
    }
  }
}`}</Code>
        </Step>
        <Step>
          Open the Command Palette, run <strong>MCP: List Servers</strong>,
          and start <code>notepal</code>.
        </Step>
        <Step>
          NotePal opens in your browser. Sign in if asked and choose{" "}
          <strong>Allow</strong>.
        </Step>
      </Steps>
      <Details title="Use it in every workspace">
        <p>
          Run <strong>MCP: Open User Configuration</strong> from the Command
          Palette and add the server there.
        </p>
      </Details>
      <Details title="Use an API key instead of signing in">
        <p>Add the key as a header:</p>
        <Code
          lang="json"
          title=".vscode/mcp.json"
        >{`{
  "servers": {
    "notepal": {
      "type": "http",
      "url": "${mcp}",
      "headers": {
        "Authorization": "Bearer np_live_YOUR_KEY"
      }
    }
  }
}`}</Code>
      </Details>

      <H2>Codex</H2>
      <Steps>
        <Step>
          <p>
            Add the server to <code>~/.codex/config.toml</code>:
          </p>
          <Code
            lang="text"
            title="config.toml"
          >{`[mcp_servers.notepal]
url = "${mcp}"`}</Code>
        </Step>
        <Step>
          <p>Sign in. NotePal opens in your browser; choose Allow.</p>
          <Code>{`codex mcp login notepal`}</Code>
        </Step>
      </Steps>
      <Details title="Use an API key instead of signing in">
        <p>
          Name the environment variable that holds your key, and skip the
          login command:
        </p>
        <Code
          lang="text"
          title="config.toml"
        >{`[mcp_servers.notepal]
url = "${mcp}"
bearer_token_env_var = "NOTEPAL_API_KEY"`}</Code>
      </Details>
      <Details title="Share it with a project">
        <p>
          Put the same lines in <code>.codex/config.toml</code> at the root of
          the project.
        </p>
      </Details>

      <H2>MCP Inspector</H2>
      <p>To try the server without an assistant, list its tools:</p>
      <Code>{`npx @modelcontextprotocol/inspector --cli ${mcp} \\
  --transport http \\
  --header "Authorization: Bearer $NOTEPAL_API_KEY" \\
  --method tools/list`}</Code>
      <p>
        Run <code>npx @modelcontextprotocol/inspector</code> without{" "}
        <code>--cli</code> for its web page. Add a server there with the
        address and the transport set to streamable HTTP; connecting sends you
        through the NotePal sign-in.
      </p>

      <H2>Other MCP clients</H2>
      <p>
        Any client that speaks Streamable HTTP works. Most take a
        configuration like this one:
      </p>
      <Code lang="json">{`{
  "mcpServers": {
    "notepal": {
      "url": "${mcp}"
    }
  }
}`}</Code>
      <ul>
        <li>
          If the client supports OAuth for MCP servers, the address is all it
          needs. It finds the sign-in endpoints by itself.
        </li>
        <li>
          If it can set request headers, add an{" "}
          <code>Authorization: Bearer</code> header with an API key.
        </li>
      </ul>
      <Details title="The client only runs local (STDIO) servers">
        <p>
          Use the <code>mcp-remote</code> bridge, which runs on your computer
          and forwards to NotePal. It opens the NotePal sign-in in your
          browser the first time.
        </p>
        <Code lang="json">{`{
  "mcpServers": {
    "notepal": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${mcp}"]
    }
  }
}`}</Code>
      </Details>

      <H2>Disconnecting</H2>
      <p>
        Remove the server in the client, or open {settings} in NotePal and
        choose <strong>Disconnect</strong> next to the app under{" "}
        <strong>Connected apps</strong>. Either way it loses access at once.
        For a client that uses an API key, revoke the key.
      </p>

      <H2>Troubleshooting</H2>
      <Details title="Claude shows &ldquo;This app can&apos;t be connected&rdquo;">
        <p>
          Check the address is exactly the one above, including{" "}
          <code>/api/mcp</code>, then remove the connector in Claude and add
          it again. If you chose <strong>Deny</strong> by mistake, choose{" "}
          <strong>Connect</strong> again.
        </p>
      </Details>
      <Details title="The sign-in page never opens, or the client says authorization failed">
        <p>
          The sign-in sends its answer to an <code>https</code> address or to{" "}
          <code>localhost</code>. A client that asks for the answer at another
          kind of address (an app link such as <code>cursor://</code>) can&apos;t
          use it. Connect that client with an API key.
        </p>
      </Details>
      <Details title="Every tool call returns 401">
        <p>
          The key was revoked, or the app was disconnected in {settings}.
          Create a new key, or connect the client again.
        </p>
      </Details>
      <Details title="A tool call says the rate limit was reached">
        <p>
          An account can make 600 tool calls an hour, 120 of them calls that
          change data. The error says how many minutes to wait. See{" "}
          <a href="/docs/mcp/tools#limits">Tools and limits</a>.
        </p>
      </Details>
      <Details title="My client isn't listed">
        <p>
          Follow <a href="#other-mcp-clients">Other MCP clients</a>. If the
          sign-in doesn&apos;t work there, use an API key.
        </p>
      </Details>
    </DocPage>
  );
}
