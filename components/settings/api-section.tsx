"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteAlertDialog } from "@/app/(main)/(routes)/_components/delete-alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createApiKey,
  listApiKeys,
  revokeApiKey,
} from "@/db/firebase/api-keys";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { ApiKeyInfo } from "@/lib/api-keys";
import { openSettings } from "./sections";
import { SectionTitle } from "./setting-row";

const MAX_API_KEYS = 5;

const day = (time: number) =>
  new Date(time).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** A key that was just made: shown once, with a button to copy it. */
function NewKey({ value, onDone }: { value: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy. Select the key and copy it yourself.");
    }
  };

  return (
    <div className="mb-4 rounded-lg border border-brand/40 bg-brand/5 px-3.5 py-3">
      <p className="text-sm font-medium text-foreground">Copy your new key now</p>
      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
        This is the only time it is shown. NotePal stores a hash of it, not the
        key.
      </p>
      <div className="mt-2.5 flex gap-2">
        <code className="min-w-0 flex-1 select-all overflow-x-auto whitespace-nowrap rounded-md border bg-background px-2.5 py-1.5 font-mono text-xs leading-5">
          {value}
        </code>
        <Button
          variant="outline"
          size="sm"
          className="h-8 shrink-0 gap-x-1.5"
          onClick={copy}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button
          size="sm"
          className="h-8 shrink-0"
          onClick={onDone}
        >
          Done
        </Button>
      </div>
    </div>
  );
}

/**
 * Settings > API keys: make a key (shown once), see the ones you have and
 * revoke them. Keys work with the REST API and the MCP server.
 */
export function ApiSection() {
  const userId = useCurrentUser()?.id;
  const queryClient = useQueryClient();
  const queryKey = ["apiKeys", userId];
  const { data: keys, isLoading } = useQuery({
    queryKey,
    queryFn: () => listApiKeys(),
    enabled: !!userId,
  });

  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  // The key whose Revoke was clicked, until it is confirmed or cancelled.
  const [confirming, setConfirming] = useState<ApiKeyInfo | null>(null);

  const full = (keys?.length ?? 0) >= MAX_API_KEYS;

  const create = async () => {
    setCreating(true);
    try {
      const result = await createApiKey(name);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setCreated(result.key);
      setName("");
      queryClient.setQueryData<ApiKeyInfo[]>(queryKey, (list) => [
        result.info,
        ...(list ?? []),
      ]);
    } catch (error) {
      console.error("Couldn't create the key.", error);
      toast.error("Couldn't create the key.");
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (key: ApiKeyInfo) => {
    setRevoking(key.id);
    try {
      await revokeApiKey(key.id);
      queryClient.setQueryData<ApiKeyInfo[]>(queryKey, (list) =>
        list?.filter((item) => item.id !== key.id)
      );
      toast.success(`Revoked “${key.name}”. It no longer works.`);
    } catch (error) {
      console.error("Couldn't revoke the key.", error);
      toast.error("Couldn't revoke the key.");
    } finally {
      setRevoking(null);
    }
  };

  return (
    <>
      <div>
        <SectionTitle>API keys</SectionTitle>
        <p className="pb-4 text-xs leading-relaxed text-muted-foreground">
          A key lets a script or another app read and change your notes, decks
          and quizzes through the NotePal API and the MCP server. Anyone with a
          key can do that, so treat it like a password. See the{" "}
          <a
            href="/docs"
            target="_blank"
            rel="noreferrer"
            className="text-foreground underline underline-offset-2"
          >
            API documentation
          </a>
          . Apps that sign in instead of using a key are in{" "}
          <button
            type="button"
            onClick={() => openSettings("apps")}
            className="text-foreground underline underline-offset-2"
          >
            Connected apps
          </button>
          .
        </p>

        {created && (
          <NewKey
            value={created}
            onDone={() => setCreated(null)}
          />
        )}

        <form
          className="flex gap-2 pb-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() && !creating && !full) create();
          }}
        >
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name, e.g. Backup script"
            aria-label="Name for the new key"
            maxLength={60}
            disabled={full}
            className="h-9 text-sm"
          />
          <Button
            type="submit"
            size="sm"
            className="h-9 shrink-0"
            disabled={!name.trim() || creating || full}
          >
            {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create key
          </Button>
        </form>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !keys?.length ? (
          <p className="rounded-lg border px-3.5 py-3 text-sm text-muted-foreground">
            You have no API keys.
          </p>
        ) : (
          <ul className="flex flex-col divide-y rounded-lg border">
            {keys.map((key) => (
              <li
                key={key.id}
                className="flex items-center justify-between gap-x-4 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">{key.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <code className="font-mono">{key.prefix}…</code> · Created{" "}
                    {day(key.createdAt)} ·{" "}
                    {key.lastUsedAt
                      ? `Last used ${day(key.lastUsedAt)}`
                      : "Never used"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  disabled={revoking === key.id}
                  onClick={() => setConfirming(key)}
                >
                  {revoking === key.id && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="pt-3 text-xs text-muted-foreground">
          Up to {MAX_API_KEYS} keys. Each can make 60 requests a minute and 2,000
          a day.
        </p>
      </div>
      <DeleteAlertDialog
        open={!!confirming}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming) void revoke(confirming);
          setConfirming(null);
        }}
        title={`Revoke “${confirming?.name ?? ""}”?`}
        description="Anything that uses this key stops working at once. This can't be undone, but you can create a new key."
        confirmLabel="Revoke"
      />
    </>
  );
}
