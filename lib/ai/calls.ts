import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type OpenAI from "openai";
import type { TokenUsage } from "@/lib/usage-config";

// The three kinds of model call the app makes outside the chat agent (a
// reply as text, a reply streamed as text, a reply as JSON), implemented
// once for providers that speak OpenAI's Chat Completions API (OpenAI,
// Google's Gemini endpoint, OpenRouter) and once for Anthropic's Messages
// API. Routes call these through `ai.text`, `ai.stream` and `ai.json`
// (lib/ai/access.ts) and never touch a provider's SDK themselves.

export type AiMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type JsonRequest = {
  /** A short name for the shape, e.g. "quiz". */
  name: string;
  /** JSON Schema of the object to return. */
  schema: Record<string, unknown>;
  /**
   * Strict: the provider guarantees the reply matches the schema (every
   * field required, no extras). Otherwise the schema is a description and
   * the caller checks what comes back.
   */
  strict?: boolean;
};

export type AiCalls = {
  text(messages: AiMessage[]): Promise<string>;
  stream(messages: AiMessage[], signal?: AbortSignal): AsyncIterable<string>;
  json(messages: AiMessage[], request: JsonRequest): Promise<unknown>;
};

/** A model call's token usage, as Chat Completions reports it. */
export type ReportedUsage =
  | { prompt_tokens?: number; completion_tokens?: number }
  | null
  | undefined;

/**
 * Adds up the tokens a request's model calls use, so that its usage can be
 * recorded while it runs (see lib/ai/access.ts). `onChange` is called
 * whenever the count grows.
 */
export const createTokenMeter = (onChange: () => void) => {
  const finished: TokenUsage = { input: 0, output: 0 };
  /** Characters written so far by calls that are still streaming. */
  let streaming = 0;

  return {
    /**
     * The tokens used so far. A call that is still streaming counts for
     * what it has written, at 4 characters a token; what it read is added
     * when it ends.
     */
    tokens: (): TokenUsage => ({
      input: finished.input,
      output: finished.output + Math.ceil(streaming / 4),
    }),

    /** Starts counting one model call. `sent` is what the model was given. */
    start(sent: unknown) {
      let written = 0;
      let ended = false;
      return {
        /** The model wrote this (text, or the arguments of a tool call). */
        wrote(text: string) {
          written += text.length;
          streaming += text.length;
          onChange();
        },
        /**
         * The call is over. `usage` is what the provider reported, which
         * replaces the estimate. A call that was stopped part-way reports
         * nothing, so what it read is estimated too.
         */
        end(usage: ReportedUsage) {
          if (ended) return;
          ended = true;
          streaming -= written;
          finished.input +=
            usage?.prompt_tokens ?? Math.ceil(JSON.stringify(sent).length / 4);
          finished.output += usage?.completion_tokens ?? Math.ceil(written / 4);
          onChange();
        },
      };
    },
  };
};

export type TokenMeter = ReturnType<typeof createTokenMeter>;

/** The first JSON object in a reply, even if it came wrapped in a code fence. */
const parseJson = (text: string | null | undefined) => {
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start === -1 || end <= start ? null : JSON.parse(text.slice(start, end + 1));
};

/** `meter`: where the calls' tokens are counted, when they count as usage. */
export const openAiCalls = (
  client: OpenAI,
  model: string,
  meter?: TokenMeter
): AiCalls => ({
  async text(messages) {
    const response = await client.chat.completions.create({ model, messages });
    meter?.start(messages).end(response.usage);
    return response.choices[0]?.message.content ?? "";
  },

  async *stream(messages, signal) {
    // Newer OpenAI models reject custom temperature/top_p, so use defaults.
    const stream = await client.chat.completions.create(
      {
        model,
        messages,
        stream: true,
        // The last chunk then carries the call's token usage.
        ...(meter && { stream_options: { include_usage: true } }),
      },
      { signal }
    );
    const call = meter?.start(messages);
    let usage: ReportedUsage;
    try {
      for await (const chunk of stream) {
        usage = chunk.usage ?? usage;
        const text = chunk.choices[0]?.delta?.content;
        if (text) {
          call?.wrote(text);
          yield text;
        }
      }
    } finally {
      // Also when the reader stopped it before the usage arrived.
      call?.end(usage);
    }
  },

  async json(messages, { name, schema, strict }) {
    const response = await client.chat.completions.create({
      model,
      messages,
      response_format: strict
        ? { type: "json_schema", json_schema: { name, strict: true, schema } }
        : { type: "json_object" },
    });
    meter?.start(messages).end(response.usage);
    return parseJson(response.choices[0]?.message.content);
  },
});

/** Said to the user when Claude declines a request. */
export class RefusedError extends Error {
  constructor() {
    super("The model declined this request.");
  }
}

/**
 * A sentence for the user when a model call failed for a reason they can
 * act on (mostly with their own key), or null for anything else.
 */
export const aiErrorMessage = (error: unknown): string | null => {
  if (error instanceof RefusedError) return error.message;
  const status = (error as { status?: unknown })?.status;
  if (status === 401 || status === 403) {
    return "The AI provider rejected the API key. Check your key in Settings > Your own keys.";
  }
  if (status === 404) {
    return "The AI provider doesn't have this model. Choose another model.";
  }
  if (status === 429) {
    return "The AI provider's rate limit or quota was reached. Try again later.";
  }
  return null;
};

/** Anthropic takes the system prompt apart from the conversation. */
const forAnthropic = (messages: AiMessage[]) => ({
  system: messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n"),
  messages: messages
    .filter((message) => message.role !== "system" && message.content.trim())
    .map(
      (message): Anthropic.MessageParam => ({
        role: message.role as "user" | "assistant",
        content: message.content,
      })
    ),
});

const textOf = (message: Anthropic.Message) => {
  if (message.stop_reason === "refusal") throw new RefusedError();
  return message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("");
};

export const anthropicCalls = (client: Anthropic, model: string): AiCalls => ({
  async text(messages) {
    return textOf(
      await client.messages.create({
        model,
        max_tokens: 16000,
        ...forAnthropic(messages),
      })
    );
  },

  async *stream(messages, signal) {
    const stream = client.messages.stream(
      { model, max_tokens: 32000, ...forAnthropic(messages) },
      { signal }
    );
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
    if ((await stream.finalMessage()).stop_reason === "refusal") {
      throw new RefusedError();
    }
  },

  async json(messages, { schema }) {
    // Structured outputs: the reply is one JSON object matching the schema.
    // (Newer Claude models don't accept a forced tool call for this.)
    const message = await client.messages.create({
      model,
      max_tokens: 16000,
      ...forAnthropic(messages),
      output_config: { format: { type: "json_schema", schema } },
    });
    return parseJson(textOf(message));
  },
});
