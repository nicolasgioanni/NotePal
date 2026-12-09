import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { operations } from "@/lib/api/openapi";
import { Code, CodeGroup } from "@/app/docs/_components/code";
import { H2, PageHeader, PageNav } from "@/app/docs/_components/doc-page";
import { endpointAnchor } from "@/app/docs/_components/nav";
import {
  describeEndpoint,
  endpointHref,
  Field,
  FieldList,
  Fields,
  findEndpoint,
  limits,
  objectIn,
  Text,
  typeOf,
} from "@/app/docs/_components/reference";
import { MethodBadge } from "@/app/docs/_components/sidebar";
import { docsUrls } from "@/app/docs/_components/urls";

type Props = { params: Promise<{ endpoint: string }> };

// One page per endpoint, all built ahead of time. Anything else is a 404.
export const dynamicParams = false;
export const generateStaticParams = () =>
  operations.map(({ method, path }) => ({ endpoint: endpointAnchor(method, path) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const operation = findEndpoint((await params).endpoint);
  return { title: operation?.summary ?? "API reference" };
}

/** A part of the reference: its name, and to the right what it applies to. */
const SectionTitle = ({ children, note }: { children: string; note?: string }) => (
  <div className="mb-1 mt-10 flex items-baseline justify-between gap-3">
    <H2>{children}</H2>
    {note && <span className="font-mono text-xs text-muted-foreground">{note}</span>}
  </div>
);

/**
 * An endpoint of the REST API. On the left: what it does, its method and
 * path, then what it takes (authorization, path, query, body), what it
 * returns and its errors. On the right (below, on narrow screens): the
 * request as code and the response.
 */
export default async function EndpointPage({ params }: Props) {
  const operation = findEndpoint((await params).endpoint);
  if (!operation) notFound();

  const { app } = docsUrls();
  const { spec, body, status, authorization, result, errors, request, responses } =
    describeEndpoint(operation, app);
  const returns = result && objectIn(result);
  const inPath = spec.parameters.filter((parameter) => parameter.in === "path");
  const inQuery = spec.parameters.filter((parameter) => parameter.in === "query");

  const parameters = (list: typeof spec.parameters) => (
    <FieldList>
      {list.map((parameter) => (
        <Field
          key={parameter.name}
          name={parameter.name}
          type={typeOf(parameter.schema)}
          required={parameter.required}
          description={[
            parameter.description,
            limits(parameter.schema) && `(${limits(parameter.schema)})`,
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ))}
    </FieldList>
  );

  return (
    <div className="min-w-0 flex-1">
      <div
        data-docs-page
        className="docs-endpoint mx-auto flex max-w-[1180px] flex-col gap-x-10 px-5 py-10 md:px-10 xl:flex-row"
      >
        <main className="docs-content min-w-0 flex-1 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground">
          <PageHeader
            section={operation.tag}
            title={operation.summary}
            lead={operation.description && <Text>{operation.description}</Text>}
          />

          <div className="flex items-center gap-3 overflow-x-auto rounded-lg border bg-muted/40 px-3 py-2.5">
            <MethodBadge
              method={operation.method}
              className="px-2 text-xs leading-6"
            />{" "}
            <code className="whitespace-nowrap font-mono text-sm text-muted-foreground">
              {/* The parts of the path that are parameters stand out. */}
              {`/api/v1${operation.path}`.split(/(\{[^}]+\})/).map((part, index) =>
                index % 2 ? (
                  <span
                    key={index}
                    className="rounded bg-foreground/[0.09] px-1 py-0.5 text-foreground"
                  >
                    {part}
                  </span>
                ) : (
                  <span
                    key={index}
                    className="text-foreground"
                  >
                    {part}
                  </span>
                )
              )}
            </code>
          </div>

          <SectionTitle>Authorization</SectionTitle>
          <FieldList>
            <Field
              name="Authorization"
              type="string"
              location="header"
              required
              description={authorization.description}
            />
          </FieldList>

          {inPath.length > 0 && (
            <>
              <SectionTitle>Path parameters</SectionTitle>
              {parameters(inPath)}
            </>
          )}

          {inQuery.length > 0 && (
            <>
              <SectionTitle>Query parameters</SectionTitle>
              {parameters(inQuery)}
            </>
          )}

          {body && (
            <>
              <SectionTitle note="application/json">Body</SectionTitle>
              <Fields
                schema={body.schema}
                showRequired
              />
            </>
          )}

          {returns && (
            <>
              <SectionTitle note={`${status} · application/json`}>Response</SectionTitle>
              <Fields
                schema={returns}
                showRequired={false}
              />
            </>
          )}

          <SectionTitle>Errors</SectionTitle>
          <FieldList>
            {errors.map(([code, error]) => (
              <Field
                key={code}
                name={code}
                description={error.description}
              />
            ))}
          </FieldList>
          <p className="mt-4 text-sm text-muted-foreground">
            Every error has the same{" "}
            <Link
              href="/docs/errors"
              className="font-medium text-foreground underline underline-offset-2"
            >
              JSON body
            </Link>
            .
          </p>

          <div className="docs-wide-only hidden xl:block">
            <PageNav href={endpointHref(operation)} />
          </div>
        </main>

        <aside className="docs-examples mt-10 min-w-0 xl:sticky xl:top-[7.5rem] xl:mt-0 xl:max-h-[calc(100vh-8.5rem)] xl:w-[440px] xl:shrink-0 xl:overflow-y-auto [&>:first-child]:mt-0">
          <CodeGroup
            label="Request, by language"
            remember="request"
            examples={request}
          />
          {responses.length === 1 ? (
            <Code
              lang="json"
              title={`Response ${responses[0].label}`}
            >
              {responses[0].code}
            </Code>
          ) : (
            <CodeGroup
              label="Response, by status"
              examples={responses}
            />
          )}
          <div className="docs-narrow-only xl:hidden">
            <PageNav href={endpointHref(operation)} />
          </div>
        </aside>
      </div>
    </div>
  );
}
