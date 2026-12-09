import { apiRoute } from "@/lib/api/http";
import { getUsage } from "@/lib/usage";

export const GET = apiRoute({}, async ({ userId }) => {
  const { percentLeft, resetsAt } = await getUsage(userId);
  return {
    percent_left: percentLeft,
    percent_used: 100 - percentLeft,
    resets_at: resetsAt.toISOString(),
  };
});
