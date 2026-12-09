import { match } from "ts-pattern";
import { aiErrorMessage, type AiMessage } from "@/lib/ai/calls";
import { auth } from "@/auth";
import { startAi } from "@/lib/ai/access";
import { textStreamResponse } from "@/lib/ai-stream";
import { rateLimit } from "@/lib/ratelimit";
import { editMessages } from "@/lib/ai-edit";

export async function POST(req: Request): Promise<Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = await rateLimit("generate", req.headers);
  if (limited) return limited;

  const { prompt, option, command, focus, before, after, inline, draft } =
    await req.json();
  if (typeof prompt !== "string") {
    return new Response("Invalid request.", { status: 400 });
  }

  // An edit of the selection comes with the text around it. What's left for
  // the prompts below is "Continue writing" and changes to its result.
  const edit = editMessages({
    option,
    prompt,
    focus,
    command,
    before,
    after,
    inline,
    draft,
  });
  const messages =
    edit ??
    (match(option)
    .with("continue", () => [
      {
        role: "system",
        content:
          "You are an AI writing assistant that continues existing text based on context from prior text. " +
          "Give more weight/priority to the later characters than the beginning ones. " +
          "Limit your response to no more than 200 characters, but make sure to construct complete sentences. " +
          "Use Markdown formatting when appropriate.",
      },
      {
        role: "user",
        content: prompt,
      },
    ])
    .with("zap", () => [
      {
        role: "system",
        content:
          "You are an AI writing assistant that generates text based on a prompt. " +
          "You take an input from the user and a command for manipulating the text. " +
          "Reply with the resulting text only. Use Markdown formatting when appropriate.",
      },
      {
        role: "user",
        content: `For this text: ${prompt}. You have to respect the command: ${command}`,
      },
    ])
    .otherwise(() => null) as AiMessage[] | null);

  if (!messages) {
    return new Response("Invalid request.", { status: 400 });
  }

  const ai = await startAi(userId);
  if (ai instanceof Response) return ai;

  try {
    return await textStreamResponse(ai.stream(messages, req.signal));
  } catch (error) {
    console.error("Generate error:", error);
    await ai.refund();
    return new Response(aiErrorMessage(error) ?? "AI request failed. Please try again.", {
      status: 500,
    });
  }
}
