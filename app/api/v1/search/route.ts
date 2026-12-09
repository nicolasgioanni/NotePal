import { apiRoute } from "@/lib/api/http";
import { searchQuery } from "@/lib/api/schemas";
import { createWorkspaceTools } from "@/lib/ai-chat/tools";

/** Keyword search over notes: the same search NotePal AI uses. */
export const GET = apiRoute({ query: searchQuery }, async ({ userId, query }) => {
  const found = (await createWorkspaceTools(userId).call("search_notes", {
    query: query.q,
  })) as { results?: unknown[] };
  return { data: found.results ?? [] };
});
