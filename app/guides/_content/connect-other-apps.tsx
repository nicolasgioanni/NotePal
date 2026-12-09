import Link from "next/link";
import { Callout, Card, Cards, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { settingsMcp } from "./images";

export const connectOtherApps: Guide = {
  slug: "connect-other-apps",
  title: "Connect Claude and other apps to your notes",
  summary:
    "Let an AI assistant such as Claude or Cursor read and write your NotePal notes through the MCP server, or use the REST API with an API key.",
  category: "share-and-connect",
  cover: settingsMcp,
  related: ["ask-notepal-ai", "publish-to-the-web", "import-and-export-notes"],
  body: (
    <>
      <p>
        NotePal has an MCP server. MCP (Model Context Protocol) is a standard
        way for AI assistants to use other apps. Once an assistant is
        connected, you can ask it about your notes or have it save something
        to NotePal from a chat in that assistant.
      </p>

      <H2>What a connected app can do</H2>
      <ul>
        <li>List, search and read your notes.</li>
        <li>Read your flashcard decks and quizzes.</li>
        <li>Create notes, folders, flashcard decks and quizzes.</li>
        <li>Add to a note or edit it.</li>
        <li>Rename, move, favorite or trash a page, or set its emoji icon.</li>
      </ul>
      <p>
        When a connected app deletes something, it goes to Trash, where you
        can restore it for 30 days.
      </p>

      <H2>Find the server address</H2>
      <p>
        Open <strong>Settings &gt; MCP server</strong> in NotePal. The page
        shows the <strong>Server address</strong> with a{" "}
        <strong>Copy</strong> button. Every app uses the same address.
      </p>
      <Screenshot
        shot={settingsMcp}
        caption="The MCP server section of Settings."
      />

      <H2>Connect Claude</H2>
      <Steps>
        <Step>
          In Claude, open <strong>Settings &gt; Connectors</strong> and choose{" "}
          <strong>Add custom connector</strong>.
        </Step>
        <Step>
          Name it NotePal, paste the server address as the URL, and choose{" "}
          <strong>Add</strong>.
        </Step>
        <Step>
          Choose <strong>Connect</strong> on the new connector. NotePal opens
          in your browser. Sign in if asked.
        </Step>
        <Step>
          On the page headed{" "}
          <strong>Claude wants to access your NotePal notes</strong>, check
          what Claude will be able to do and choose <strong>Allow</strong>.
        </Step>
        <Step>
          Back in Claude, turn the connector on in a chat and ask about your
          notes.
        </Step>
      </Steps>
      <p>
        Claude Code, Cursor, VS Code, Codex and other MCP clients each have
        their own steps. They are in the docs under{" "}
        <Link href="/docs/mcp/clients">Connect a client</Link>.
      </p>

      <H2>Disconnect an app</H2>
      <p>
        Open <strong>Settings &gt; Connected apps</strong>, find the app and
        choose <strong>Disconnect</strong>. It can no longer read or change
        your notes. To use it again, connect it again from the app.
      </p>

      <H2>Use the REST API</H2>
      <p>
        For scripts and your own programs, NotePal has a REST API that reads
        and writes notes, folders, flashcard decks and quizzes. It needs an
        API key.
      </p>
      <Steps>
        <Step>
          Open <strong>Settings &gt; API keys</strong>.
        </Step>
        <Step>
          Type a name for the key and choose <strong>Create key</strong>.
        </Step>
        <Step>
          Copy the key straight away. It is shown only once.
        </Step>
      </Steps>
      <Callout kind="warning">
        An API key can read and change your notes, folders, flashcard decks
        and quizzes, and use up your daily AI usage. Do not share it. You can have
        up to 5 keys, and <strong>Revoke</strong> stops one working at once.
      </Callout>

      <H2>Read the docs</H2>
      <Cards>
        <Card
          href="/docs/mcp"
          title="MCP overview"
        >
          What the MCP server is and how apps sign in.
        </Card>
        <Card
          href="/docs/mcp/tools"
          title="Tools and limits"
        >
          Every action a connected app can take.
        </Card>
        <Card
          href="/docs"
          title="API quickstart"
        >
          Create a key and make your first requests.
        </Card>
        <Card
          href="/docs/api"
          title="API reference"
        >
          Every endpoint and field.
        </Card>
      </Cards>
    </>
  ),
};
