import "server-only";

import {
  createMcpHandler,
  fromJsonSchema,
  McpServer,
} from "@modelcontextprotocol/server";
import { createWorkspaceTools, WRITE_TOOLS } from "@/lib/ai-chat/tools";
import { limitBy } from "@/lib/ratelimit";

// The MCP server: the tools NotePal AI has in the app (lib/ai-chat/tools.ts),
// offered to any MCP client the user connects. The tools are the same code,
// bound to the user the request was authenticated as, so there is nothing
// here an MCP client can do that the chat in the app can't. No tool calls a
// model, so MCP use doesn't count as AI usage.

// (WRITE_TOOLS, the tools that create or change something, have a lower
// rate limit.)

const TITLES: Record<string, string> = {
  list_notes: "List notes",
  search_notes: "Search notes",
  read_note: "Read a note",
  list_study_sets: "List flashcard decks and quizzes",
  read_flashcard_deck: "Read a flashcard deck",
  read_quiz: "Read a quiz",
  create_note: "Create a note",
  append_to_note: "Add to a note",
  edit_note: "Edit a note",
  create_flashcard_deck: "Create a flashcard deck",
  create_quiz: "Create a quiz",
  list_folders: "List folders",
  create_folder: "Create a folder",
  move_item: "Move an item to a folder",
  rename_item: "Rename an item",
  set_favorite: "Add to or remove from Favorites",
  set_icon: "Set or remove an icon",
  delete_item: "Move an item to the trash",
};

const text = (value: unknown, isError = false) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value) }],
  ...(isError && { isError: true }),
});

/** A server with the workspace tools of one user, for one request. */
const serverFor = (userId: string, app: string) => {
  const server = new McpServer(
    {
      name: "notepal",
      title: "NotePal",
      version: "1.0.0",
      websiteUrl: app,
      // What a client shows next to the connector's name.
      icons: [{ src: `${app}/icon.png`, mimeType: "image/png", sizes: ["512x512"] }],
    },
    {
      instructions: `NotePal is the user's study notebook: notes written in Markdown, flashcard decks and quizzes, which can be put in folders. Search or list before reading, and read a note before quoting or changing it. Deleting moves an item to the trash, where the user can restore it in the app for 30 days. Items open in the app at ${app}/documents/{id} for notes, ${app}/flashcards/{id} for decks and ${app}/quiz/{id} for quizzes.`,
    }
  );
  // In the app's chat, a tool that changes something only proposes it
  // unless the user chose otherwise. Here every call is carried out straight
  // away, because an MCP client asks its user to approve each tool call
  // before making it. edit_note's description says so.
  const tools = createWorkspaceTools(userId);

  for (const tool of tools.definitions) {
    const writes = WRITE_TOOLS.has(tool.name);
    server.registerTool(
      tool.name,
      {
        title: TITLES[tool.name],
        description: tool.description ?? undefined,
        inputSchema: fromJsonSchema(
          tool.parameters as Parameters<typeof fromJsonSchema>[0]
        ),
        annotations: {
          readOnlyHint: !writes,
          // An edit replaces the text it names. A delete goes to the trash,
          // which only the app can restore from.
          destructiveHint: ["edit_note", "delete_item"].includes(tool.name),
          openWorldHint: false,
        },
      },
      async (args) => {
        // Limits are per user, not per IP: requests from a hosted client
        // such as Claude all come from the same few addresses.
        const limits = await Promise.all([
          limitBy("mcp", userId),
          writes ? limitBy("mcpWrite", userId) : null,
        ]);
        const blocked = limits.find((limit) => limit && !limit.success);
        if (blocked) {
          const minutes = Math.max(1, Math.ceil((blocked.reset - Date.now()) / 60_000));
          return text(
            {
              error: `Rate limit reached: ${blocked.limit} ${blocked === limits[1] ? "changes" : "tool calls"} an hour. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
            },
            true
          );
        }

        const result = await tools.call(tool.name, args as Record<string, unknown>);
        const failed =
          !!result && typeof result === "object" && "error" in result;
        return text(result, failed);
      }
    );
  }
  return server;
};

/**
 * Serves MCP over Streamable HTTP, statelessly: every request gets a fresh
 * server for the user it was authenticated as (passed as `authInfo` by the
 * route, which has already checked the token).
 */
export const mcpHandler = createMcpHandler(
  (context) => {
    const extra = context.authInfo?.extra as
      | { userId?: string; app?: string }
      | undefined;
    if (!extra?.userId || !extra.app) throw new Error("Not authenticated");
    return serverFor(extra.userId, extra.app);
  },
  { onerror: (error) => console.error("MCP error:", error.message) }
);
