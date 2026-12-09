"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteAlertDialog } from "@/app/(main)/(routes)/_components/delete-alert-dialog";
import { Button } from "@/components/ui/button";
import { disconnectApp, listConnectedApps } from "@/db/firebase/oauth";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Grant } from "@/lib/oauth/tokens";
import { SectionTitle } from "./setting-row";

const day = (time: number) =>
  new Date(time).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/**
 * Settings > Connected apps: the apps the user allowed to use
 * their notes through the MCP server (by signing in, not with a key), each
 * with a button to disconnect it.
 */
export function ConnectedApps() {
  const userId = useCurrentUser()?.id;
  const queryClient = useQueryClient();
  const queryKey = ["connectedApps", userId];
  const { data: apps, isLoading } = useQuery({
    queryKey,
    queryFn: () => listConnectedApps(),
    enabled: !!userId,
  });
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  // The app whose Disconnect was clicked, until it is confirmed or cancelled.
  const [confirming, setConfirming] = useState<Grant | null>(null);

  const disconnect = async (app: Grant) => {
    setDisconnecting(app.id);
    try {
      await disconnectApp(app.id);
      queryClient.setQueryData<Grant[]>(queryKey, (list) =>
        list?.filter((item) => item.id !== app.id)
      );
      toast.success(`Disconnected ${app.clientName}. It can no longer use your notes.`);
    } catch (error) {
      console.error("Couldn't disconnect the app.", error);
      toast.error("Couldn't disconnect the app.");
    } finally {
      setDisconnecting(null);
    }
  };

  return (
    <div>
      <SectionTitle>Connected apps</SectionTitle>
      <p className="pb-4 text-xs leading-relaxed text-muted-foreground">
        Apps you allowed to use your notes by signing in, such as Claude
        connected to the NotePal MCP server. See{" "}
        <a
          href="/docs/mcp"
          target="_blank"
          rel="noreferrer"
          className="text-foreground underline underline-offset-2"
        >
          how to connect one
        </a>
        .
      </p>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !apps?.length ? (
        <p className="rounded-lg border px-3.5 py-3 text-sm text-muted-foreground">
          No apps are connected.
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-lg border">
          {apps.map((app) => (
            <li
              key={app.id}
              className="flex items-center justify-between gap-x-4 px-3.5 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm text-foreground">{app.clientName}</p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {app.redirectHost} · Connected {day(app.createdAt)} · Last
                  used {day(app.lastUsedAt)}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={disconnecting === app.id}
                onClick={() => setConfirming(app)}
              >
                {disconnecting === app.id && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Disconnect
              </Button>
            </li>
          ))}
        </ul>
      )}
      <DeleteAlertDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming) void disconnect(confirming);
          setConfirming(null);
        }}
        title={`Disconnect ${confirming?.clientName ?? ""}?`}
        description="It can no longer read or change your notes. To use it again, connect it again from the app."
        confirmLabel="Disconnect"
      />
    </div>
  );
}
