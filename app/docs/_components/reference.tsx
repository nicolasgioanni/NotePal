import { openApiDocument, operations, type Operation } from "@/lib/api/openapi";
import { ChevronRight } from "lucide-react";
import type { CodeExample } from "./code";
import { endpointAnchor } from "./nav";

// What the API reference pages share: the OpenAPI document's shapes, and
// how a schema's fields are drawn. Everything shown comes from the
// document served at /api/v1/openapi.json, which is generated from the zod
// schemas the routes validate with.

export type Schema = {
  type?: string | string[];
  description?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  enum?: unknown[];
  const?: unknown;
  anyOf?: Schema[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
};

export type OperationObject = {
  parameters: {
    name: string;
    in: string;
    required: boolean;
    description?: string;
    schema: Schema;
  }[];
  requestBody?: {
    content: { "application/json": { schema: Schema; example?: unknown } };
  };
  responses: Record<
    string,
    {
      description: string;
      content?: { "application/json": { schema: Schema; example?: unknown } };
    }
  >;
};

/** "string", "integer", "array of objects", "string or null"… */
export const typeOf = (schema: Schema): string => {
  if (schema.anyOf) {
    return [...new Set(schema.anyOf.map(typeOf))].join(" or ");
  }
  if (schema.enum) return schema.enum.map((value) => `"${value}"`).join(" | ");
  if (schema.const !== undefined) return String(schema.const);
  if (schema.type === "array") {
    return `array of ${schema.items ? typeOf(schema.items) : "any"}s`;
  }
  return Array.isArray(schema.type)
    ? schema.type.join(" or ")
    : (schema.type ?? "any");
};

/** Limits worth showing next to a field. */
export const limits = (schema: Schema) =>
  [
    schema.default !== undefined && `default ${JSON.stringify(schema.default)}`,
    // (An integer with no limit of its own carries JavaScript's largest
    // safe integer as its bounds; that isn't worth showing.)
    schema.minimum !== undefined &&
      Math.abs(schema.minimum) < Number.MAX_SAFE_INTEGER &&
      `min ${schema.minimum}`,
    schema.maximum !== undefined &&
      Math.abs(schema.maximum) < Number.MAX_SAFE_INTEGER &&
      `max ${schema.maximum}`,
    schema.maxLength !== undefined && `up to ${schema.maxLength.toLocaleString("en")} characters`,
    schema.minItems !== undefined && `at least ${schema.minItems}`,
    schema.maxItems !== undefined && `at most ${schema.maxItems}`,
  ]
    .filter(Boolean)
    .join(", ");

/** The object inside a schema, if its fields are worth listing. */
export const objectIn = (schema: Schema): Schema | undefined =>
  schema.properties
    ? schema
    : schema.items
      ? objectIn(schema.items)
      : schema.anyOf?.map(objectIn).find(Boolean);

/** Text from the OpenAPI document, with `backticked` words as code. */
export const Text = ({ children }: { children: string }) =>
  children.split("`").map((part, index) =>
    index % 2 ? (
      <code
        key={index}
        className="rounded bg-foreground/[0.07] px-1 py-0.5 font-mono text-[0.92em] text-foreground"
      >
        {part}
      </code>
    ) : (
      part
    )
  );

const Chip = ({ children, strong }: { children: React.ReactNode; strong?: boolean }) => (
  <span
    className={
      strong
        ? "rounded bg-foreground/[0.09] px-1.5 text-[11px] font-medium leading-[18px] text-foreground"
        : "rounded bg-muted px-1.5 font-mono text-[11px] leading-[18px] text-muted-foreground"
    }
  >
    {children}
  </span>
);

/**
 * One field: its name, then its type, where it goes (for a header) and
 * whether it is required, then what it is.
 */
export function Field({
  name,
  type,
  location,
  required,
  description,
  children,
}: {
  name: string;
  type?: string;
  location?: string;
  required?: boolean;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <li className="py-3.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <code className="font-mono text-[13px] font-semibold text-foreground">
          {name}
        </code>
        {/* (The spaces keep the words apart when the page is copied.) */}
        {type && <> <Chip>{type}</Chip></>}
        {location && <> <Chip>{location}</Chip></>}
        {required && <> <Chip strong>required</Chip></>}
      </div>
      {description && (
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          <Text>{description}</Text>
        </p>
      )}
      {children}
    </li>
  );
}

/** A list of fields, with a rule between one and the next. */
export const FieldList = ({ children }: { children: React.ReactNode }) => (
  <ul className="flex flex-col divide-y border-t">{children}</ul>
);

/**
 * The fields of an object. An object or a list of objects inside it has
 * its own fields behind a row that opens.
 */
export function Fields({
  schema,
  showRequired,
  depth = 0,
}: {
  schema: Schema;
  showRequired: boolean;
  depth?: number;
}) {
  return (
    <FieldList>
      {Object.entries(schema.properties ?? {}).map(([name, field]) => {
        const nested = depth < 2 ? objectIn(field) : undefined;
        const note = limits(field);
        return (
          <Field
            key={name}
            name={name}
            type={typeOf(field)}
            required={showRequired && schema.required?.includes(name)}
            description={[field.description, note && `(${note})`]
              .filter(Boolean)
              .join(" ")}
          >
            {nested && (
              <details className="group mt-2.5 rounded-lg border">
                <summary className="flex cursor-pointer select-none list-none items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                  Fields of <code className="font-mono">{name}</code>
                </summary>
                <div className="border-t px-3 [&>ul]:border-t-0">
                  <Fields
                    schema={nested}
                    showRequired={showRequired}
                    depth={depth + 1}
                  />
                </div>
              </details>
            )}
          </Field>
        );
      })}
    </FieldList>
  );
}

/** The address of an endpoint's page in the reference. */
export const endpointHref = ({ method, path }: Pick<Operation, "method" | "path">) =>
  `/docs/api/${endpointAnchor(method, path)}`;

/** What stands in for {id} in the example requests. */
const ID_PLACEHOLDER: Record<string, string> = {
  Notes: "NOTE_ID",
  "Flashcard decks": "DECK_ID",
  Quizzes: "QUIZ_ID",
};

/**
 * One request as code, in each language the docs show: cURL and
 * JavaScript's fetch (Node 18 or later, in a module). Both read the key
 * from the NOTEPAL_API_KEY environment variable.
 */
export const requestExamples = ({
  method,
  url,
  body,
}: {
  method: string;
  url: string;
  body?: unknown;
}): CodeExample[] => {
  const hasBody = body !== undefined;
  const verb = method.toUpperCase();
  // Indented to sit inside fetch's options.
  const json = JSON.stringify(body, null, 2)?.replace(/\n/g, "\n  ");
  return [
    {
      label: "cURL",
      lang: "bash",
      code: [
        `curl${verb === "GET" ? "" : ` -X ${verb}`} "${url}" \\`,
        `  -H "Authorization: Bearer $NOTEPAL_API_KEY"${hasBody ? " \\" : ""}`,
        ...(hasBody
          ? [
              `  -H "Content-Type: application/json" \\`,
              // A single quote can't appear inside a single-quoted shell string.
              `  -d '${JSON.stringify(body).replace(/'/g, `'\\''`)}'`,
            ]
          : []),
      ].join("\n"),
    },
    {
      label: "JavaScript",
      lang: "javascript",
      code: [
        `const response = await fetch("${url}", {`,
        ...(verb === "GET" ? [] : [`  method: "${verb}",`]),
        `  headers: {`,
        "    Authorization: `Bearer ${process.env.NOTEPAL_API_KEY}`,",
        ...(hasBody ? [`    "Content-Type": "application/json",`] : []),
        `  },`,
        ...(hasBody ? [`  body: JSON.stringify(${json}),`] : []),
        `});`,
        `const data = await response.json();`,
      ].join("\n"),
    },
  ];
};

/** One endpoint as the OpenAPI document describes it, and its examples. */
export const describeEndpoint = (operation: Operation, app: string) => {
  const { method, path, tag } = operation;
  const document = openApiDocument(app);
  const spec = (document.paths[path] as Record<string, OperationObject>)[method];
  const body = spec.requestBody?.content["application/json"];
  const status = operation.status ?? 200;
  const url =
    `${app}/api/v1` +
    path.replace("{id}", ID_PLACEHOLDER[tag] ?? "ID") +
    (path === "/search" ? "?q=photosynthesis" : "");

  return {
    spec,
    body,
    status,
    /** How every request is authorized, from the document's security scheme. */
    authorization: document.components.securitySchemes.apiKey,
    result: spec.responses[status].content?.["application/json"].schema,
    errors: Object.entries(spec.responses).filter(([code]) => Number(code) >= 400),
    request: requestExamples({ method, url, ...(body && { body: body.example ?? {} }) }),
    // One tab for each response the document has an example of.
    responses: Object.entries(spec.responses).flatMap(([code, response]) => {
      const example = response.content?.["application/json"].example;
      return example === undefined
        ? []
        : [{ label: code, lang: "json" as const, code: JSON.stringify(example, null, 2) }];
    }),
  };
};

export const findEndpoint = (slug: string) =>
  operations.find(({ method, path }) => endpointAnchor(method, path) === slug);
