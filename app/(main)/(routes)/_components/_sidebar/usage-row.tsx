"use client";

import { Sparkles } from "lucide-react";
import { openSettings } from "@/components/settings/sections";
import { formatReset, useUsage } from "@/hooks/use-usage";

/**
 * How much of today's AI usage limit is left, at the bottom of the sidebar.
 * Opens Settings > NotePal AI, which explains what counts as usage.
 */
export function UsageRow() {
  const { percentLeft, resetsAt, isLoaded } = useUsage();

  return (
    <button
      className="nav-row"
      title={`AI usage left today. Resets at ${formatReset(resetsAt)}.`}
      onClick={() => openSettings("ai")}
    >
      <Sparkles />
      <span className="truncate">AI usage</span>
      <span className="ml-auto shrink-0 text-xs font-normal tabular-nums">
        {isLoaded ? `${percentLeft}% left` : "–"}
      </span>
    </button>
  );
}
