import type { Metadata } from "next";
import Link from "next/link";
import { AUTO_MODEL, CURATED_MODELS } from "@/lib/ai/models";
import {
  DAILY_USAGE,
  LECTURE_AUDIO_USAGE,
  OUTPUT_WEIGHT,
  USAGE_EXAMPLES,
  percentOf,
  percentText,
  usageUnits,
} from "@/lib/usage-config";
import { Code } from "@/app/docs/_components/code";
import { DocPage, H2, H3 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "AI usage and rate limits" };

/** The models the examples are worked out for: Auto, then two by name. */
const EXAMPLE_MODELS = [
  { name: "Auto", multiplier: AUTO_MODEL.multiplier },
  ...["openai/gpt-6-luna", "openai/gpt-6.1-terra"]
    .map((id) => CURATED_MODELS.find((model) => model.id === id))
    .filter((model) => model !== undefined),
];

const number = (value: number) => value.toLocaleString("en-US");

export default async function Usage() {
  const { api } = docsUrls();

  return (
    <DocPage
      href="/docs/usage"
      title="AI usage and rate limits"
      lead="How much AI an account can use in a day, what counts toward that, and how many requests an API key can make."
    >
      <H2>AI usage</H2>
      <p>
        Every account has a daily limit on how much AI it can use. There are
        no credits to count: the app and the API show the limit as a
        percentage that starts at 100% each day and goes down as AI is used.
        It goes back to 100% at 00:00 UTC, and what isn&apos;t used
        doesn&apos;t carry over. Reading and writing notes, decks and quizzes
        doesn&apos;t count.
      </p>

      <H3>What a request uses</H3>
      <p>
        What a request uses follows the tokens the model used, as the model
        reports them. A token is about 4 characters of text.
      </p>
      <ul>
        <li>
          <strong>Input tokens</strong> are what the model reads: your
          message, the notes sent with it, the earlier messages of the chat,
          and NotePal&apos;s own instructions. When NotePal AI searches or
          reads notes it calls the model again for each round, and every
          round reads the conversation so far again.
        </li>
        <li>
          <strong>Output tokens</strong> are what the model writes. One
          output token counts as {OUTPUT_WEIGHT} input tokens.
        </li>
      </ul>
      <p>
        The total is multiplied by the{" "}
        <Link href="/docs/models">multiplier of the model</Link> chosen in the
        app, and that is the share of the daily limit the request uses:
      </p>
      <Code
        lang="text"
        title="Formula"
      >{`share of the daily limit = (input tokens + ${OUTPUT_WEIGHT} × output tokens) × multiplier / ${number(DAILY_USAGE)}`}</Code>
      <p>
        There is no minimum and nothing is rounded up per request, so a short
        question uses a fraction of a percent. A model that costs more per
        token has a higher multiplier and uses the limit up faster; every
        model&apos;s multiplier is on the{" "}
        <Link href="/docs/models">Models</Link> page. Some examples:
      </p>
      <table>
        <thead>
          <tr>
            <th>Request</th>
            <th>Input tokens</th>
            <th>Output tokens</th>
            {EXAMPLE_MODELS.map((model) => (
              <th key={model.name}>
                {model.name} (×{model.multiplier})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {USAGE_EXAMPLES.map((example) => (
            <tr key={example.name}>
              <td>{example.name}</td>
              <td>{number(example.input)}</td>
              <td>{number(example.output)}</td>
              {EXAMPLE_MODELS.map((model) => (
                <td key={model.name}>
                  {percentText(
                    usageUnits(example, model.multiplier),
                    DAILY_USAGE
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Transcribing lecture audio is not counted by tokens: every 5 minutes
        of audio uses{" "}
        {percentOf(LECTURE_AUDIO_USAGE, DAILY_USAGE)}% of the daily
        limit, whichever model is chosen.
      </p>
      <p>
        Usage is counted while a request runs, not only when it ends: the
        percentage goes down as a long answer is written. A request that is
        stopped part-way counts for what was read and written until then. If
        a request fails, what it used is taken back.
      </p>
      <p>
        The API has one AI endpoint, <code>POST /ask</code>. Its response says
        what share of the daily limit it used in{" "}
        <code>usage_percent</code>.
      </p>

      <H3>Checking what is left</H3>
      <Code>{`curl "${api}/usage" -H "Authorization: Bearer $NOTEPAL_API_KEY"`}</Code>
      <Code
        lang="json"
        title="Response"
      >{`{ "percent_left": 86, "percent_used": 14, "resets_at": "2026-12-08T00:00:00.000Z" }`}</Code>

      <H3>Reaching the limit</H3>
      <p>
        At 0% nothing runs and the answer is a 402:
      </p>
      <Code
        lang="json"
        title="402 response"
      >{`{
  "error": {
    "code": "usage_limit_reached",
    "message": "You've reached today's AI usage limit. It resets at 00:00 UTC (in 5 hours)."
  }
}`}</Code>
      <p>
        A request that reaches the limit while it runs is stopped there. In
        the chat, NotePal AI ends its answer with a line saying so.
      </p>
      <p>
        A model that runs on{" "}
        <Link href="/docs/models">your own OpenAI, Anthropic or Google key</Link>{" "}
        doesn&apos;t count as AI usage for chat and generation.
      </p>

      <H2>Rate limits</H2>
      <p>
        Each API key can make <strong>60 requests a minute</strong> and{" "}
        <strong>2,000 a day</strong>. Every response says where the key stands
        on the limit that is closest to running out:
      </p>
      <table>
        <thead>
          <tr>
            <th>Header</th>
            <th>Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>X-RateLimit-Limit</code></td>
            <td>Requests allowed in the window.</td>
          </tr>
          <tr>
            <td><code>X-RateLimit-Remaining</code></td>
            <td>Requests left in the window.</td>
          </tr>
          <tr>
            <td><code>X-RateLimit-Reset</code></td>
            <td>When the window resets, in seconds since 1970 (UTC).</td>
          </tr>
        </tbody>
      </table>
      <p>
        Over the limit, the answer is a 429 with the code{" "}
        <code>rate_limited</code> and a <code>Retry-After</code> header giving
        the seconds to wait.
      </p>
      <p>
        The MCP server has its own limits, per account: 600 tool calls an
        hour, of which 120 can be calls that create or change something.
      </p>
    </DocPage>
  );
}
