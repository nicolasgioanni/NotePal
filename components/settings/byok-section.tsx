"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProviderLogo, providerOf } from "@/components/provider-logo";
import { useAiStatus, useSetAiStatus } from "@/hooks/use-ai-status";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import {
  BYOK_PROVIDER_IDS,
  BYOK_PROVIDERS,
  CURATED_MODELS,
  AUTO,
  parseOwnModel,
  type ByokProvider,
} from "@/lib/ai/models";
import { openSettings } from "./sections";
import { SectionTitle, SettingRow, SettingSelect } from "./setting-row";

/** One provider: its saved key (last 4 characters) or a field to add one. */
function ProviderKey({
  provider,
  saved,
  available,
}: {
  provider: ByokProvider;
  saved?: { last4: string };
  available: boolean;
}) {
  const { name, placeholder } = BYOK_PROVIDERS[provider];
  const setStatus = useSetAiStatus();
  const queryClient = useQueryClient();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/ai/key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || typeof result.last4 !== "string") {
        toast.error(result.error ?? "Couldn't save the key.");
        return;
      }
      setKey("");
      setStatus((status) => ({
        ...status,
        keys: { ...status.keys, [provider]: { last4: result.last4 } },
      }));
      queryClient.invalidateQueries({ queryKey: ["providerModels"] });
      toast.success(
        result.model
          ? `Key saved. NotePal AI now uses ${result.model} on your ${name} account.`
          : `Key saved. Choose a ${name} model in the model menu.`
      );
    } catch (error) {
      console.error("Couldn't save the key.", error);
      toast.error("Couldn't save the key.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/ai/key?provider=${provider}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      setStatus((status) => {
        const keys = { ...status.keys };
        delete keys[provider];
        return { ...status, keys };
      });
      toast.success(`${name} key removed.`);
    } catch (error) {
      console.error("Couldn't remove the key.", error);
      toast.error("Couldn't remove the key.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-x-4">
      <div className="min-w-0 sm:w-40 sm:shrink-0">
        <p className="flex items-center gap-2 text-sm text-foreground">
          <ProviderLogo provider={provider} />
          {name}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {saved ? (
            <>
              Key ending in <code className="font-mono">{saved.last4}</code>
            </>
          ) : (
            "No key saved"
          )}
        </p>
      </div>
      {saved ? (
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 self-start sm:self-auto"
          disabled={busy}
          onClick={remove}
        >
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Remove key
        </Button>
      ) : (
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (key.trim() && !busy) save();
          }}
        >
          <Input
            type="password"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            placeholder={placeholder}
            aria-label={`${name} API key`}
            autoComplete="off"
            spellCheck={false}
            disabled={!available}
            className="h-8 min-w-0 font-mono text-sm"
          />
          <Button
            type="submit"
            size="sm"
            className="h-8 shrink-0"
            disabled={!key.trim() || busy || !available}
          >
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </form>
      )}
    </li>
  );
}

/** Settings > NotePal AI > Model: which model answers. */
export function ModelRow() {
  const status = useAiStatus();
  const { settings } = useSettings();
  const update = useUpdateSettings();

  if (!status) return null;

  const own = parseOwnModel(settings.aiModel);
  const usingOwn = own && status.keys[own.provider] ? own : null;
  if (!usingOwn && !status.openRouter) return null;

  return (
    <div className="pb-8">
      <SectionTitle>Model</SectionTitle>
      {usingOwn ? (
        <SettingRow
          title="Model"
          description={`NotePal AI is using your ${BYOK_PROVIDERS[usingOwn.provider].name} key. Change the model in the model menu of the NotePal AI message box.`}
        >
          <span className="text-sm text-muted-foreground">{usingOwn.model}</span>
        </SettingRow>
      ) : (
        <SettingRow
          title="Model"
          description="The model NotePal AI uses for chat, writing, flashcards and quizzes. Auto lets NotePal pick. A model's multiplier is applied to what each request uses of your daily limit."
        >
          <SettingSelect
            label="Model"
            value={
              CURATED_MODELS.find((model) => model.id === settings.aiModel)?.id ??
              AUTO
            }
            onChange={(aiModel) => update({ aiModel })}
            options={[
              {
                value: AUTO,
                label: "Auto",
                icon: <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />,
              },
              ...CURATED_MODELS.map((model) => ({
                value: model.id,
                icon: <ProviderLogo provider={providerOf(model.id)} />,
                label:
                  model.multiplier === 1
                    ? model.name
                    : `${model.name} (${model.multiplier}× usage)`,
              })),
            ]}
          />
        </SettingRow>
      )}
      <p className="pt-1 text-xs text-muted-foreground">
        To use a model on your own OpenAI, Anthropic or Google account, add a
        key in{" "}
        <button
          type="button"
          onClick={() => openSettings("byok")}
          className="text-foreground underline underline-offset-2"
        >
          Your own keys
        </button>
        .
      </p>
    </div>
  );
}

/**
 * Settings > Your own keys: the user's own OpenAI, Anthropic and Google API
 * keys. A key is sent to the server once, to be checked with its provider
 * and encrypted; only its last 4 characters ever come back.
 */
export function ByokSection() {
  const status = useAiStatus();
  const { settings } = useSettings();

  if (!status) return null;

  const own = parseOwnModel(settings.aiModel);
  const usingOwn = own && status.keys[own.provider] ? own : null;

  return (
    <div>
      <SectionTitle>Your own keys</SectionTitle>
      <p className="pb-4 text-xs leading-relaxed text-muted-foreground">
        Add a key from OpenAI, Anthropic or Google to use that
        provider&apos;s models on your own account. Requests made with your
        key don&apos;t count as AI usage, except lecture transcription. A key is checked
        with its provider, stored encrypted, and never shown again.
      </p>
      <ul className="flex flex-col divide-y rounded-lg border">
        {BYOK_PROVIDER_IDS.map((provider) => (
          <ProviderKey
            key={provider}
            provider={provider}
            saved={status.keys[provider]}
            available={status.byokAvailable}
          />
        ))}
      </ul>
      {!status.byokAvailable && (
        <p className="pt-2 text-xs text-muted-foreground">
          Saving keys isn&apos;t set up on this deployment.
        </p>
      )}

      {Object.keys(status.keys).length > 0 && (
        <>
          <SectionTitle className="mt-8">Model</SectionTitle>
          <SettingRow
            title="Model in use"
            description="Models from a provider you saved a key for are in the model menu of the NotePal AI message box, in their own group."
          >
            <span className="text-sm text-muted-foreground">
              {usingOwn ? usingOwn.model : "An included model"}
            </span>
          </SettingRow>
        </>
      )}
    </div>
  );
}
