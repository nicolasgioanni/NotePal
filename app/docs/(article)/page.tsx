import type { Metadata } from "next";
import Link from "next/link";
import { Callout, Card, Cards, Step, Steps } from "@/app/docs/_components/blocks";
import { Code, CodeGroup } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { requestExamples } from "@/app/docs/_components/reference";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "Quickstart" };

export default async function Quickstart() {
  const { app, api } = docsUrls();

  return (
    <DocPage
      href="/docs"
      title="Quickstart"
      lead="Create an API key and make your first requests: list your notes, create one, and ask NotePal AI a question."
    >
      <p>
        The NotePal API reads and writes the notes, folders, flashcard decks
        and quizzes in your NotePal account. It is a JSON API over HTTPS. Every request is
        made with an API key and only ever touches the account the key belongs
        to. You need a NotePal account and a terminal.
      </p>

      <H2>Step 1: Create an API key</H2>
      <Steps>
        <Step>
          In NotePal, open{" "}
          <a href={`${app}/dashboard?settings=api-keys`}>
            Settings &gt; API keys
          </a>
          .
        </Step>
        <Step>
          Type a name for the key and choose <strong>Create key</strong>.
        </Step>
        <Step>
          Copy the key. It starts with <code>np_live_</code> and is shown only
          once.
        </Step>
      </Steps>
      <Callout>
        A demo account can create keys too. They stop working when the demo
        account is deleted.
      </Callout>
      <p>Put it in an environment variable so the examples below can use it:</p>
      <Code>{`export NOTEPAL_API_KEY="np_live_YOUR_KEY"`}</Code>

      <H2>Step 2: List your notes</H2>
      <p>Send the key as a Bearer token. This lists your five newest notes:</p>
      <CodeGroup
        label="Request, by language"
        remember="request"
        examples={requestExamples({ method: "get", url: `${api}/notes?limit=5` })}
      />
      <Code
        lang="json"
        title="Response"
      >{`{
  "data": [
    {
      "id": "IAIEL5EeXZOblXUZFhfL",
      "title": "Photosynthesis",
      "folder_id": "PAZImL7nKT3Js4Z44yoG",
      "characters": 1482,
      "created_at": "2026-12-05T19:28:03.041Z",
      "updated_at": null
    }
  ],
  "has_more": true,
  "next_cursor": "IAIEL5EeXZOblXUZFhfL"
}`}</Code>

      <H2>Step 3: Create a note</H2>
      <CodeGroup
        label="Request, by language"
        remember="request"
        examples={requestExamples({
          method: "post",
          url: `${api}/notes`,
          body: {
            title: "Krebs cycle",
            markdown: "## Steps\n\n1. Acetyl-CoA joins oxaloacetate.",
          },
        })}
      />
      <p>
        The note appears in the app straight away. Its content is Markdown, the
        same as in the editor.
      </p>

      <H2>Step 4: Ask NotePal AI</H2>
      <CodeGroup
        label="Request, by language"
        remember="request"
        examples={requestExamples({
          method: "post",
          url: `${api}/ask`,
          body: { question: "What do my notes say about the Calvin cycle?" },
        })}
      />
      <p>
        This runs the same assistant as the app. It searches and reads your
        notes and returns one answer with the notes it used. It counts
        toward the account&apos;s daily{" "}
        <Link href="/docs/usage">AI usage</Link>.
      </p>

      <H2>Next steps</H2>
      <Cards>
        <Card
          href="/docs/authentication"
          title="Authentication"
        >
          What a key can do and how to keep it safe.
        </Card>
        <Card
          href="/docs/errors"
          title="Errors and pagination"
        >
          The error format and how lists are paged.
        </Card>
        <Card
          href="/docs/api"
          title="API reference"
        >
          Every endpoint and field.
        </Card>
        <Card
          href="/docs/mcp"
          title="MCP"
        >
          Connect Claude or Cursor to your notes.
        </Card>
      </Cards>
    </DocPage>
  );
}
