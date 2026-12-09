import { startAi } from "@/lib/ai/access";
import { ApiError, apiRoute, notFound } from "@/lib/api/http";
import { askBody } from "@/lib/api/schemas";
import { attachedItem, runAgent, systemPrompt } from "@/lib/ai-chat/agent";
import { createWorkspaceTools } from "@/lib/ai-chat/tools";
import { sourceHref } from "@/lib/ai-chat/protocol";
import { appOrigin } from "@/lib/origin";
import { userRef } from "@/lib/firebase-admin";
import { languageInstruction } from "@/lib/user-settings";
import type { ChatSourceType } from "@/models/types";

export const maxDuration = 60;

/**
 * Runs NotePal AI once on a question and returns its answer. It has the
 * same tools as in the app, except edit_note, and they make their changes
 * at once (there is nobody to accept a proposal). The tokens it uses count
 * against the account's daily AI usage, like a message in the app, unless
 * the chosen model runs on the account's own API key. Nothing is saved as a
 * chat.
 */
export const POST = apiRoute({ body: askBody }, async ({ userId, body, req }) => {
  const tools = createWorkspaceTools(userId);
  const attached = body.note_id
    ? await tools.readAttached([{ type: "document", id: body.note_id }])
    : [];
  if (body.note_id && attached.length === 0) throw notFound("note");

  const ai = await startAi(userId);
  if (ai instanceof Response) {
    const { error } = (await ai.json()) as { error: string };
    throw new ApiError(402, "usage_limit_reached", error);
  }

  try {
    const user = await userRef(userId).get();
    const answer = await runAgent({
      ai,
      tools,
      signal: req.signal,
      withoutTools: ["edit_note"],
      instructions:
        systemPrompt(user.get("name")) +
        "\n\nThis question comes through the API, not the app: you can't change the text of existing notes here (there is no edit_note tool), so say so if asked to. Everything else works." +
        (await languageInstruction(userId)),
      history: [],
      message: [...attached.map(attachedItem), body.question].join("\n\n"),
    });

    // The app's private links become ordinary links to the item.
    const origin = appOrigin(req);
    return {
      answer: answer
        .trim()
        .replace(
          /notepal:\/\/(document|flashcards|quiz)\/([A-Za-z0-9]+)\/?/g,
          (_link, type: ChatSourceType, id: string) =>
            origin + sourceHref({ type, id })
        ),
      sources: tools.sources(),
      model: ai.model,
      usage_percent: await ai.settle(),
    };
  } catch (error) {
    await ai.refund();
    throw error;
  }
});
