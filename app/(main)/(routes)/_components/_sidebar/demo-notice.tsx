"use client";

import { Clock } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";

/** Tells demo users their account is temporary. */
export function DemoNotice() {
  const user = useCurrentUser();
  if (!user?.isDemo) return null;

  return (
    <div className="flex gap-x-2.5 rounded-lg border bg-background px-3 py-2.5 shadow-card">
      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="flex flex-col gap-y-0.5 text-xs">
        <span className="font-semibold text-foreground">Demo account</span>
        <span className="text-muted-foreground">
          It&apos;s deleted automatically 24 hours after it was created.
        </span>
      </div>
    </div>
  );
}
