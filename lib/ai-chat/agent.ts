import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import type { AiAccess } from "@/lib/ai/access";
import { RefusedError, type ReportedUsage } from "@/lib/ai/calls";
import type { WorkspaceTools } from "@/lib/ai-chat/tools";
import { MAX_MESSAGE_CHARS } from "@/lib/ai-chat/protocol";
import { withCommand } from "@/lib/skills";
import type { ChatMessage, ChatSourceType } from "@/models/types";

// The NotePal AI agent: one user message in, an answer out, with rounds of
// tool calls in between (lib/ai-chat/tools.ts). Used by the chat in the app
// (/api/ai-chat, which streams and saves it) and by the public API's "ask"
// endpoint. The loop is written twice, because a tool call looks different
// in each API: once for Chat Completions (OpenAI, Google's Gemini endpoint,
// and every provider behind OpenRouter) and once for Anthropic's Messages
// API, used when someone brings their own Anthropic key.

/**
 * Model calls per message: each round of tool calls is one. Every call
 * reads the whole conversation so far again, which is why a message with
 * many rounds counts for more usage (lib/ai/access.ts).
 */
const MAX_STEPS = 6;

/**
 * The most a model may write in one call, in tokens (about 3,000 words).
 * Without a ceiling, a request like "write the longest story you can" runs
 * until the model's own limit, which can be tens of thousands of words:
 * minutes of waiting, and paid for by the app.
 */
const MAX_OUTPUT_TOKENS = 4_000;
/** Claude's ceiling also has to hold its thinking, so it is set higher. */
const MAX_ANTHROPIC_TOKENS = 12_000;

/** Added to an answer that was cut off at the ceiling. */
const CUT_OFF =
  "\n\n*This answer reached the length limit for one message. Ask me to continue and I'll pick up where it stopped.*";

/** Added to an answer that was stopped at the account's daily usage limit. */
const LIMIT_REACHED =
  "\n\n*You reached today's AI usage limit while I was working on this, so I stopped here. It resets at 00:00 UTC.*";

// How the model is told about changing the workspace. In the app's chat
// that follows the user's edit mode (the `aiEditMode` setting): every
// change waits for the user to accept it, or is made as the tool is called.
const ASKS = `- Nothing you do changes the workspace right away. Every tool that creates, changes or deletes something only proposes it: the user sees each proposal under your answer with Accept and Reject buttons (a change to a note's text as a diff), and it is carried out when they accept it.
- So word what you did as a proposal ("I proposed renaming the heading", "I proposed a new note"), not as something done ("the heading is now renamed"), and say that it is applied once they accept it. Don't repeat the proposed content in your answer.
- A proposed item doesn't exist yet and has no id: don't link to it, and don't call a tool that needs it (for example moving a note you just proposed creating). Propose the first step, and say you can do the next one once they have accepted it.
- A proposal exists only if you called its tool in this turn: never write that you proposed something without making the call.`;
const APPLIES = `- Changes are made as you call the tools, because the user chose not to be asked first. They see each one under your answer (a change to a note's text as a diff).
- Say in a sentence or two what you changed, link what you made, and don't repeat the changed content in your answer.
- A change exists only if you called its tool in this turn: never write that you changed something without making the call.`;

/**
 * `asks`: the tools that change something only propose it (see
 * createWorkspaceTools).
 */
export const systemPrompt = (name?: string | null, asks = false) =>
  `You are NotePal AI, the study assistant built into the note-taking app NotePal.${
    name ? ` You are talking with ${name}.` : ""
  } Today is ${new Date().toDateString()}.

You work in the user's workspace through tools: their notes (Markdown documents, sometimes in folders), flashcard decks and quizzes.

Using the workspace:
- When a question is about the user's notes, their studies, or a topic their notes might cover, search or list first, then read the relevant notes before answering. Search matches keywords literally, so try a second wording before concluding that nothing exists.
- Only say a note contains something if a tool showed you that it does. If the notes don't cover the question, say so, and then help from general knowledge, making clear which part is not from their notes.
- Questions that have nothing to do with their notes can be answered directly.

Changing the workspace:
- You can act in the app when asked: create a note, a flashcard deck, a quiz or a folder, add to the end of a note, change text that is already in a note, move or rename an item, set or remove its emoji icon, add it to Favorites or take it out, and delete it. Do it only when the user asks for that item to be made, saved or changed ("make me a note", "save these as flashcards", "fix the typos in this note"), not when they just want to see something in the chat. Write complete, well-organized content.
- To change text that is already in a note (fix, rewrite, shorten, reorder, remove, or insert somewhere other than the end), use edit_note. Read the note first, copy each "find" passage exactly from it, and put every change to one note in a single call. If the tool reports a passage it couldn't match, correct it and call the tool again.
- Use append_to_note only to add new content at the end of a note.
- Deleting moves the item to the trash, where the user can restore it for 30 days; a folder takes everything inside it along. Delete only what the user named, and if it is not clear which item they mean, ask before deleting.
${asks ? ASKS : APPLIES}

Referring to items:
- Whenever you mention a note, deck or quiz, write it as a Markdown link with its exact id: [Title](notepal://document/ID) for notes, [Title](notepal://flashcards/ID) for decks, [Title](notepal://quiz/ID) for quizzes. The app shows these as buttons that open the item.
- Mention the note next to the information you took from it. Never make up an id, and never show a bare id or notepal:// address.

Style: answer in Markdown, concisely. One answer can be about 3,000 words at most, so when asked for something very long, write a complete piece within that and offer to continue. Use short paragraphs, lists, tables for comparisons and fenced code blocks for code. Headings are optional and never larger than ##. When quizzing, ask one question at a time and wait for the answer unless asked otherwise.`;

/** Added to the system prompt for a chat in a note's side panel. */
export const openNotePrompt = (note: { id: string; title: string }) =>
  `

The open note: the user is writing to you from the side panel of their note "${note.title.replace(/"/g, "'")}" (id ${note.id}). Its current content comes with their message, marked as attached, so you don't need to read it with a tool. "This note", "the note" and "it" mean this note, and a question is about this note unless it says otherwise. When they ask for flashcards or a quiz without naming a source, make them from this note. Use the tools when a question goes beyond this note.`;

/** An attached note, deck or quiz, inlined into the user's message. */
export const attachedItem = (item: {
  type: ChatSourceType;
  id: string;
  title: string;
  text: string;
}) =>
  `<attached type="${item.type}" id="${item.id}" title="${item.title.replace(/"/g, "'")}">\n${
    item.text.trim() || "(empty)"
  }\n</attached>`;

const outcome = {
  pending: "The user has not decided yet. Nothing has changed.",
  accepted: "The user accepted it and it was carried out.",
  rejected: "The user rejected it. Nothing was changed.",
};

/** A saved message's text as the model should see it. */
const savedText = (message: ChatMessage) => {
  // A message sent with a slash command reads as "/name what was typed".
  let content = (
    message.role === "user"
      ? withCommand(message.skill, message.content)
      : message.content
  ).slice(0, MAX_MESSAGE_CHARS);
  if (message.role === "user" && message.attachments?.length) {
    // Their text isn't repeated; the model can read them again by id.
    content += `\n\n(Attached: ${message.attachments
      .map((item) => `${item.type} "${item.title}", id ${item.id}`)
      .join("; ")})`;
  }
  return content;
};

/** What became of a saved change, as the result of the call that made it. */
const savedResult = (
  change: { status: keyof typeof outcome; auto?: boolean },
  id?: string
) =>
  JSON.stringify({
    ...(change.auto
      ? { done: true }
      : { proposed: true, outcome: outcome[change.status] }),
    // The item a "create" made, so the model can link to it from now on.
    ...(id && { id }),
  });

const parsed = (json: string): Record<string, unknown> => {
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
};

// Tool calls aren't saved, but an answer that says "I proposed an edit"
// with no call before it teaches the model to say so without calling the
// tool. So each saved change is replayed as the tool call it came from,
// with what became of it as its result: what the user decided, or that it
// was done at once.
const savedCalls = (message: ChatMessage) =>
  message.role !== "assistant"
    ? []
    : [
        ...(message.edits ?? []).map((edit) => ({
          id: `call_${edit.id.replace(/[^A-Za-z0-9]/g, "")}`,
          name: "edit_note",
          input: {
            id: edit.noteId,
            summary: edit.summary,
            edits: edit.hunks.map((hunk) => ({
              find: hunk.before,
              replace: hunk.after,
            })),
          } as Record<string, unknown>,
          result: savedResult(edit),
        })),
        ...(message.actions ?? []).map((action) => ({
          id: `call_${action.id.replace(/[^A-Za-z0-9]/g, "")}`,
          name: action.tool,
          input: parsed(action.input),
          result: savedResult(action, action.resultId),
        })),
      ];

export type AgentEvents = {
  /** The next piece of the answer. */
  onText?: (delta: string) => void;
  /** A tool is about to run. */
  onToolStart?: (name: string, rawArguments: string) => void;
  /** A tool has finished. */
  onToolEnd?: (name: string) => void;
};

type AgentRun = {
  ai: AiAccess;
  tools: WorkspaceTools;
  instructions: string;
  /** Earlier messages of the chat, oldest first. */
  history: ChatMessage[];
  /** The user's new message (with any attached items inlined). */
  message: string;
  /**
   * Instructions for this turn only (a skill the user ran). They go next to
   * the message, not into the system prompt.
   */
  turnInstructions?: string;
  signal?: AbortSignal;
  /** Names of tools the model isn't offered. */
  withoutTools?: string[];
} & AgentEvents;

/**
 * Answers `message`, calling tools as the model asks for them, and resolves
 * with the answer's full text.
 */
export const runAgent = (run: AgentRun): Promise<string> =>
  run.ai.anthropic ? runWithAnthropic(run, run.ai.anthropic) : runWithChat(run);

// --- Chat Completions ---

/**
 * A piece of a model's reasoning, as OpenRouter streams it. Models that
 * think before calling a tool need these handed back with the tool results,
 * unchanged.
 */
type ReasoningDetail = {
  type?: string;
  index?: number;
  text?: string;
  summary?: string;
  data?: string;
  [key: string]: unknown;
};

/** Joins streamed pieces of the same reasoning item back together. */
const addReasoning = (all: ReasoningDetail[], pieces: ReasoningDetail[]) => {
  for (const piece of pieces) {
    const last = all[all.length - 1];
    if (last && last.type === piece.type && last.index === piece.index) {
      for (const key of ["text", "summary", "data"] as const) {
        if (typeof piece[key] === "string") {
          last[key] = (last[key] ?? "") + piece[key];
        }
      }
      for (const [key, value] of Object.entries(piece)) {
        if (!["text", "summary", "data"].includes(key) && value != null) {
          last[key] = value;
        }
      }
    } else {
      all.push({ ...piece });
    }
  }
};

async function runWithChat({
  ai,
  tools,
  instructions,
  history,
  message,
  turnInstructions,
  signal,
  withoutTools = [],
  onText,
  onToolStart,
  onToolEnd,
}: AgentRun): Promise<string> {
  const conversation: ChatCompletionMessageParam[] = [
    { role: "system", content: instructions },
    ...history.flatMap((saved): ChatCompletionMessageParam[] => {
      const calls = savedCalls(saved);
      const content = savedText(saved);
      if (saved.role === "user") return [{ role: "user", content }];
      return [
        ...(calls.length > 0
          ? [
              {
                role: "assistant" as const,
                content: null,
                tool_calls: calls.map((call) => ({
                  id: call.id,
                  type: "function" as const,
                  function: {
                    name: call.name,
                    arguments: JSON.stringify(call.input),
                  },
                })),
              },
              ...calls.map((call) => ({
                role: "tool" as const,
                tool_call_id: call.id,
                content: call.result,
              })),
            ]
          : []),
        { role: "assistant" as const, content },
      ];
    }),
    ...(turnInstructions
      ? [{ role: "system" as const, content: turnInstructions }]
      : []),
    { role: "user", content: message },
  ];
  const offered: ChatCompletionTool[] = tools.definitions
    .filter((tool) => !withoutTools.includes(tool.name))
    .map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description ?? undefined,
        parameters: tool.parameters ?? undefined,
        strict: tool.strict,
      },
    }));
  let answer = "";

  for (let step = 0; step < MAX_STEPS; step++) {
    // The account has reached its daily usage limit: stop here.
    let limitReached = step > 0 && ai.limitReached();
    if (limitReached) {
      answer += LIMIT_REACHED;
      onText?.(LIMIT_REACHED);
      break;
    }
    const stream = await ai.openai!.chat.completions.create(
      {
        model: ai.model,
        stream: true,
        messages: conversation,
        tools: offered,
        // Gemini's endpoint takes the older name for the same limit.
        ...(ai.provider === "google"
          ? { max_tokens: MAX_OUTPUT_TOKENS }
          : { max_completion_tokens: MAX_OUTPUT_TOKENS }),
        // Out of steps: make the model answer with what it has.
        ...(step === MAX_STEPS - 1 && { tool_choice: "none" as const }),
        // When usage is counted, the last chunk carries the call's tokens.
        ...(ai.meter && { stream_options: { include_usage: true } }),
      },
      { signal }
    );

    let text = "";
    let cutOff = false;
    const calls: {
      id: string;
      name: string;
      arguments: string;
      /** Gemini's thought signature, which must go back with the call. */
      extra_content?: unknown;
    }[] = [];
    const reasoning: ReasoningDetail[] = [];
    // Counted as it is written, so usage is recorded while the answer
    // streams and the answer stops when the day's limit is reached.
    const counted = ai.meter?.start([conversation, offered]);
    let usage: ReportedUsage;
    try {
      for await (const chunk of stream) {
        if (ai.limitReached()) {
          // (Leaving the loop also ends the model's stream.)
          limitReached = true;
          break;
        }
        usage = chunk.usage ?? usage;
        const delta = chunk.choices[0]?.delta as
          | ((typeof chunk.choices)[0]["delta"] & {
              reasoning_details?: ReasoningDetail[];
            })
          | undefined;
        if (chunk.choices[0]?.finish_reason === "length") cutOff = true;
        if (!delta) continue;
        if (delta.content) {
          text += delta.content;
          answer += delta.content;
          onText?.(delta.content);
          counted?.wrote(delta.content);
        }
        // A tool call arrives in pieces: its id and name, then its arguments.
        for (const piece of delta.tool_calls ?? []) {
          const call = (calls[piece.index] ??= { id: "", name: "", arguments: "" });
          if (piece.id) call.id = piece.id;
          if (piece.function?.name) call.name += piece.function.name;
          if (piece.function?.arguments) {
            call.arguments += piece.function.arguments;
            counted?.wrote(piece.function.arguments);
          }
          const extra = (piece as { extra_content?: unknown }).extra_content;
          if (extra) call.extra_content = extra;
        }
        if (Array.isArray(delta.reasoning_details)) {
          addReasoning(reasoning, delta.reasoning_details);
        }
      }
    } finally {
      // Also when the user pressed stop before the usage arrived.
      counted?.end(usage);
    }

    // Stopped part-way: say so, and don't run a tool call that may be
    // incomplete.
    if (limitReached) {
      answer += LIMIT_REACHED;
      onText?.(LIMIT_REACHED);
      break;
    }

    // Cut off at the ceiling: say so, and don't run a tool call whose
    // arguments stopped half-way.
    if (cutOff) {
      answer += CUT_OFF;
      onText?.(CUT_OFF);
      break;
    }

    const made = calls.filter((call) => call?.name);
    if (made.length === 0) break;

    // Hand the model back its own turn, then the result of each call.
    conversation.push({
      role: "assistant",
      content: text || null,
      tool_calls: made.map((call, index) => ({
        id: call.id || `call_${step}_${index}`,
        type: "function" as const,
        function: { name: call.name, arguments: call.arguments || "{}" },
        ...(call.extra_content !== undefined && {
          extra_content: call.extra_content,
        }),
      })),
      ...(reasoning.length > 0 && { reasoning_details: reasoning }),
    } as ChatCompletionMessageParam);
    for (const [index, call] of made.entries()) {
      onToolStart?.(call.name, call.arguments);
      conversation.push({
        role: "tool",
        tool_call_id: call.id || `call_${step}_${index}`,
        content: await tools.run(call.name, call.arguments),
      });
      onToolEnd?.(call.name);
    }
    // Text written before a tool call is followed by more text.
    if (text) {
      answer += "\n\n";
      onText?.("\n\n");
    }
  }

  return answer;
}

// --- Anthropic Messages ---

async function runWithAnthropic(
  {
    ai,
    tools,
    instructions,
    history,
    message,
    turnInstructions,
    signal,
    withoutTools = [],
    onText,
    onToolStart,
    onToolEnd,
  }: AgentRun,
  client: Anthropic
): Promise<string> {
  const conversation: Anthropic.MessageParam[] = [
    ...history.flatMap((saved): Anthropic.MessageParam[] => {
      const calls = savedCalls(saved);
      const content = savedText(saved);
      if (saved.role === "user") {
        return content.trim() ? [{ role: "user", content }] : [];
      }
      return [
        ...(calls.length > 0
          ? [
              {
                role: "assistant" as const,
                content: calls.map(
                  (call): Anthropic.ToolUseBlockParam => ({
                    type: "tool_use",
                    id: call.id,
                    name: call.name,
                    input: call.input,
                  })
                ),
              },
              {
                role: "user" as const,
                content: calls.map(
                  (call): Anthropic.ToolResultBlockParam => ({
                    type: "tool_result",
                    tool_use_id: call.id,
                    content: call.result,
                  })
                ),
              },
            ]
          : []),
        ...(content.trim() ? [{ role: "assistant" as const, content }] : []),
      ];
    }),
    // Claude takes them in the user's turn, ahead of the message.
    {
      role: "user",
      content: turnInstructions ? `${turnInstructions}\n\n${message}` : message,
    },
  ];
  const offered: Anthropic.Tool[] = tools.definitions
    .filter((tool) => !withoutTools.includes(tool.name))
    .map((tool) => ({
      name: tool.name,
      description: tool.description ?? undefined,
      input_schema: tool.parameters as Anthropic.Tool.InputSchema,
    }));
  let answer = "";

  for (let step = 0; step < MAX_STEPS; step++) {
    const stream = client.messages.stream(
      {
        model: ai.model,
        max_tokens: MAX_ANTHROPIC_TOKENS,
        system: instructions,
        messages: conversation,
        tools: offered,
        // Out of steps: make the model answer with what it has.
        ...(step === MAX_STEPS - 1 && { tool_choice: { type: "none" as const } }),
      },
      { signal }
    );
    let text = "";
    stream.on("text", (delta) => {
      text += delta;
      answer += delta;
      onText?.(delta);
    });
    const reply = await stream.finalMessage();

    // A refusal can cut a tool call off part-way: never run that turn's tools.
    if (reply.stop_reason === "refusal") throw new RefusedError();

    // Cut off at the ceiling: say so, and don't run a tool call whose input
    // stopped half-way.
    if (reply.stop_reason === "max_tokens") {
      answer += CUT_OFF;
      onText?.(CUT_OFF);
      break;
    }

    const calls = reply.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
    );
    if (calls.length === 0) break;

    // The model's turn goes back whole (its thinking blocks included), then
    // every result in one message.
    conversation.push({ role: "assistant", content: reply.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const call of calls) {
      const input = (call.input ?? {}) as Record<string, unknown>;
      onToolStart?.(call.name, JSON.stringify(input));
      results.push({
        type: "tool_result",
        tool_use_id: call.id,
        content: JSON.stringify(await tools.call(call.name, input)),
      });
      onToolEnd?.(call.name);
    }
    conversation.push({ role: "user", content: results });
    if (text) {
      answer += "\n\n";
      onText?.("\n\n");
    }
  }

  return answer;
}
