import type { Metadata } from "next";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "Errors and pagination" };

const ERRORS = [
  ["400", "invalid_request", "A field is missing or wrong. The message names it."],
  ["401", "unauthorized", "The key is missing, wrong or revoked."],
  ["402", "usage_limit_reached", "Today's AI usage limit is reached. The message says when it resets."],
  ["404", "not_found", "No item with that id, or it is in the trash."],
  ["429", "rate_limited", "Too many requests. Wait for the time in Retry-After."],
  ["500", "internal_error", "Something went wrong on the server."],
];

export default async function Errors() {
  const { api } = docsUrls();

  return (
    <DocPage
      href="/docs/errors"
      title="Errors and pagination"
      lead="How the API reports a failed request, and how list endpoints split their results into pages."
    >
      <H2>Errors</H2>
      <p>
        A failed request has a 4xx or 5xx status and a JSON body with a{" "}
        <code>code</code> to check in code and a <code>message</code> to read:
      </p>
      <Code
        lang="json"
        title="404 response"
      >{`{
  "error": {
    "code": "not_found",
    "message": "No note with that id."
  }
}`}</Code>
      <table>
        <thead>
          <tr>
            <th>Status</th>
            <th>Code</th>
            <th>Meaning</th>
          </tr>
        </thead>
        <tbody>
          {ERRORS.map(([status, code, meaning]) => (
            <tr key={code}>
              <td>{status}</td>
              <td>
                <code>{code}</code>
              </td>
              <td>{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Validation errors name the field, for example{" "}
        <code>limit: Too big: expected number to be &lt;=100</code> or{" "}
        <code>questions.0: Add at least one wrong option.</code>
      </p>

      <H2>Pagination</H2>
      <p>
        List endpoints return items newest first, <code>limit</code> at a time
        (20 unless you ask for another number, 100 at most). The response says
        whether there are more:
      </p>
      <Code
        lang="json"
        title="Response"
      >{`{
  "data": [ ... ],
  "has_more": true,
  "next_cursor": "EOep4Ku4GnUD9IqH6TJr"
}`}</Code>
      <p>
        To get the next page, pass <code>next_cursor</code> as{" "}
        <code>cursor</code>. On the last page <code>has_more</code> is false
        and <code>next_cursor</code> is null.
      </p>
      <Code>{`curl "${api}/notes?limit=20&cursor=EOep4Ku4GnUD9IqH6TJr" \\
  -H "Authorization: Bearer $NOTEPAL_API_KEY"`}</Code>

      <H2>Ids and dates</H2>
      <p>
        Ids are strings; treat them as opaque. Dates are ISO 8601 in UTC, such
        as <code>2026-12-05T19:28:03.041Z</code>. Items in the trash are left
        out of lists and answer 404 when fetched.
      </p>
    </DocPage>
  );
}
