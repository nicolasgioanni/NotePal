import type { Metadata } from "next";
import { Callout } from "@/app/docs/_components/blocks";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "Authentication" };

export default async function Authentication() {
  const { app, api } = docsUrls();

  return (
    <DocPage
      href="/docs/authentication"
      title="Authentication"
      lead="Every request carries an API key. This page covers how to send it, what it can do, and how to keep it safe."
    >
      <H2>Sending the key</H2>
      <p>
        Put the key in the <code>Authorization</code> header of every request:
      </p>
      <Code lang="http">{`Authorization: Bearer np_live_YOUR_KEY`}</Code>
      <p>
        A request without a valid key gets a 401 with the code{" "}
        <code>unauthorized</code>. Keys are not accepted in the URL.
      </p>

      <H2>Creating and revoking keys</H2>
      <p>
        Keys are managed in{" "}
        <a href={`${app}/dashboard?settings=api-keys`}>
          Settings &gt; API keys
        </a>
        . Each key has a name you choose, and the list shows when it was
        created and last used. <strong>Revoke</strong> deletes a key, and
        requests made with it fail from then on. An account can have 5 keys.
      </p>

      <H2>What a key can do</H2>
      <p>
        A key acts as the account it was created in. It can read, create and
        change that account&apos;s notes, folders, flashcard decks and quizzes,
        move them to the trash, and use its daily AI usage. It can&apos;t reach
        another account&apos;s data, change account settings, create other
        keys or delete anything permanently.
      </p>

      <H2>Keeping keys safe</H2>
      <ul>
        <li>
          A key is shown once, when it is created. NotePal stores only a
          SHA-256 hash of it, so a lost key can&apos;t be recovered: revoke it
          and create another.
        </li>
        <li>
          Call the API from a server or a script, not from a web page. The API
          sends no CORS headers, so browsers on other sites can&apos;t call it
          with your key.
        </li>
        <li>
          Keep keys out of source control. Read them from an environment
          variable:
        </li>
      </ul>
      <Code>{`export NOTEPAL_API_KEY="np_live_YOUR_KEY"

curl "${api}/notes" -H "Authorization: Bearer $NOTEPAL_API_KEY"`}</Code>
      <Callout kind="warning">
        If a key may have leaked, revoke it. Revoking takes effect at once.
      </Callout>
    </DocPage>
  );
}
