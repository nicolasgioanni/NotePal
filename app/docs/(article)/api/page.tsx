import type { Metadata } from "next";
import Link from "next/link";
import { operations } from "@/lib/api/openapi";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { endpointHref } from "@/app/docs/_components/reference";
import { MethodBadge } from "@/app/docs/_components/sidebar";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "API reference" };

/** The reference's front page: the basics, then every endpoint by group. */
export default function ApiOverview() {
  const { api } = docsUrls();
  const tags = [...new Set(operations.map((operation) => operation.tag))];

  return (
    <DocPage
      href="/docs/api"
      title="API reference"
      lead="The REST API reads and writes your notes, folders, flashcard decks and quizzes. Each endpoint has its own page with its parameters, an example request and an example response."
    >
      <H2>Base URL</H2>
      <Code lang="text">{api}</Code>
      <p>
        Every request needs an <Link href="/docs/authentication">API key</Link>{" "}
        in the <code>Authorization</code> header. Bodies and responses are
        JSON. Lists are <Link href="/docs/errors">paged</Link>, and errors have
        one <Link href="/docs/errors">format</Link>.
      </p>
      <Code lang="http">{`Authorization: Bearer np_live_YOUR_KEY`}</Code>
      <p>
        The reference is generated from the{" "}
        <a href={`${api}/openapi.json`}>OpenAPI 3.1 document</a>, which you can
        load into any OpenAPI tool.
      </p>

      {tags.map((tag) => (
        <section key={tag}>
          <H2>{tag}</H2>
          <ul className="not-prose flex flex-col divide-y rounded-lg border">
            {operations
              .filter((operation) => operation.tag === tag)
              .map((operation) => (
                <li key={operation.method + operation.path}>
                  <Link
                    href={endpointHref(operation)}
                    className="flex items-center gap-3 px-3.5 py-2.5 outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:bg-foreground/[0.055]"
                  >
                    <MethodBadge
                      method={operation.method}
                      className="w-11 text-[11px] leading-5"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      {operation.summary}
                    </span>
                    <span className="hidden shrink-0 truncate font-mono text-xs text-muted-foreground sm:block">
                      /api/v1{operation.path}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </DocPage>
  );
}
