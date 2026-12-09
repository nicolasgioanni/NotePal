"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProviderLogo, providerOf } from "@/components/provider-logo";
import { buttonVariants } from "@/components/ui/button";
import { openSettings } from "@/components/settings/sections";
import { useAiStatus, useProviderModels } from "@/hooks/use-ai-status";
import { useUsage } from "@/hooks/use-usage";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import {
  BYOK_PROVIDER_IDS,
  AUTO,
  AUTO_MODEL,
  BYOK_PROVIDERS,
  includedModel,
  CURATED_MODELS,
  MODEL_PROVIDERS,
  ownModelId,
  parseOwnModel,
} from "@/lib/ai/models";

const item = "cursor-pointer gap-2";
const multiplier = "ml-auto shrink-0 pl-3 text-xs tabular-nums text-muted-foreground";
const check = "h-4 w-4 shrink-0 text-brand";
const heading = "text-xs font-medium text-muted-foreground";

/**
 * The model menu of the message box, also on the pages that create
 * flashcards and quizzes. Its first level lists providers, and each
 * opens a second menu with that provider's models (beside the first on a
 * wide screen, in its place on a phone):
 *
 * - the included models, which count toward the daily AI usage limit, each
 *   with the multiplier it puts on what a message uses;
 * - for every provider the user saved their own API key for, that
 *   provider's models, which don't count.
 *
 * "Auto", at the top, leaves the choice of model to the app. The choice is
 * saved in the user's settings. With one included model and no key saved,
 * it still shows which model answers and how to get more.
 */
export const ModelPicker = ({
  onClosed,
  variant = "composer",
  disabled,
}: {
  /** Called once the menu has closed, to put focus back in the box. */
  onClosed?: () => void;
  /**
   * How the button looks: the quiet pill of the message box, or an outlined
   * button, for the pages that create flashcards and quizzes.
   */
  variant?: "composer" | "button";
  disabled?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  // Room for a second menu beside the first.
  const wide = useMediaQuery("(min-width: 640px)");
  /** On a narrow screen, the provider whose models are shown. */
  const [drill, setDrill] = useState<string | null>(null);
  const status = useAiStatus();
  const { settings } = useSettings();
  const update = useUpdateSettings();
  const usage = useUsage();
  const providers = BYOK_PROVIDER_IDS.filter((id) => status?.keys[id]);
  const lists = useProviderModels(providers, open);

  if (!status) return null;

  // A model of a provider whose key was removed falls back to an included one.
  const own = parseOwnModel(settings.aiModel);
  const usingOwn = own && status.keys[own.provider] ? own : null;
  const included = status.openRouter
    ? CURATED_MODELS
    : [
        {
          id: "",
          // Shown by its curated name when it is one of those models.
          name:
            CURATED_MODELS.find((model) =>
              model.id.endsWith(`/${status.defaultModel}`)
            )?.name ?? status.defaultModel,
          multiplier: 1,
        },
      ];
  // Auto is offered when there are models to pick from; it is also what
  // an account is on until a model is chosen.
  const onAuto =
    status.openRouter &&
    !usingOwn &&
    !CURATED_MODELS.some((model) => model.id === settings.aiModel);
  const chosenIncluded = status.openRouter ? includedModel(settings.aiModel).id : "";
  const label = usingOwn
    ? (lists[providers.indexOf(usingOwn.provider)]?.data?.find(
        (model) => model.id === usingOwn.model
      )?.name ?? usingOwn.model)
    : onAuto
      ? "Auto"
      : (included.find((model) => model.id === chosenIncluded)?.name ?? "Model");

  // Whose model is answering, for the logo. (Without OpenRouter, the one
  // included model is OpenAI's.)
  const includedProvider = (id: string) => (id ? providerOf(id) : "openai");
  const currentProvider = usingOwn
    ? usingOwn.provider
    : includedProvider(chosenIncluded);

  const choose = (aiModel: string) => {
    update({ aiModel });
    setOpen(false);
    setDrill(null);
  };

  // Each provider and its models. On a wide screen a provider opens a
  // second menu beside the first; on a narrow one there is no room beside
  // it, so its models take the first menu's place, with a row to go back.
  const groups = [
    ...(status.openRouter ? Object.entries(MODEL_PROVIDERS) : []).map(
      ([provider, name]) => {
        const current =
          !usingOwn && !onAuto && providerOf(chosenIncluded) === provider;
        return {
          key: provider,
          own: false,
          provider,
          name,
          current,
          models: CURATED_MODELS.filter(
            (model) => providerOf(model.id) === provider
          ).map((model) => (
            <DropdownMenuItem
              key={model.id}
              onSelect={() => choose(model.id)}
              className={item}
            >
              <ProviderLogo provider={provider} />
              <span className="min-w-0 flex-1 truncate">{model.name}</span>
              <span className={multiplier}>×{model.multiplier}</span>
              {current && model.id === chosenIncluded && (
                <Check className={check} />
              )}
            </DropdownMenuItem>
          )),
        };
      }
    ),
    ...providers.map((provider, index) => {
      const { data, isLoading, isError } = lists[index];
      return {
        key: `own-${provider}`,
        own: true,
        provider: provider as string,
        name: BYOK_PROVIDERS[provider].name,
        current: usingOwn?.provider === provider,
        models: (
          <>
            {isLoading && (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                Loading models...
              </p>
            )}
            {isError && (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">
                Couldn&apos;t load the models. Check the key in Settings.
              </p>
            )}
            {data?.map((model) => (
              <DropdownMenuItem
                key={model.id}
                onSelect={() => choose(ownModelId(provider, model.id))}
                className={item}
              >
                <ProviderLogo provider={provider} />
                <span className="min-w-0 flex-1 truncate">{model.name}</span>
                {usingOwn?.provider === provider &&
                  usingOwn.model === model.id && <Check className={check} />}
              </DropdownMenuItem>
            ))}
          </>
        ),
      };
    }),
  ];
  const opened = wide ? undefined : groups.find((group) => group.key === drill);

  const providerRow = (group: (typeof groups)[number]) => {
    const row = (
      <>
        <ProviderLogo provider={group.provider} />
        <span className="min-w-0 flex-1 truncate">{group.name}</span>
        {group.current && <Check className={check} />}
      </>
    );
    return wide ? (
      <DropdownMenuSub key={group.key}>
        <DropdownMenuSubTrigger className={item}>{row}</DropdownMenuSubTrigger>
        <DropdownMenuPortal>
          <DropdownMenuSubContent className="max-h-80 w-64 overflow-y-auto">
            {group.models}
          </DropdownMenuSubContent>
        </DropdownMenuPortal>
      </DropdownMenuSub>
    ) : (
      <DropdownMenuItem
        key={group.key}
        // Stays open: the provider's models are shown in its place.
        onSelect={(event) => {
          event.preventDefault();
          setDrill(group.key);
        }}
        className={item}
      >
        {row}
        <ChevronRight className="h-4 w-4 shrink-0" />
      </DropdownMenuItem>
    );
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // The next time, it opens on the list of providers again.
        if (!next) setDrill(null);
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Model: ${label}`}
          title="Choose the model"
          disabled={disabled}
          className={
            variant === "button"
              ? cn(
                  buttonVariants({ variant: "outline" }),
                  "min-w-0 max-w-[220px] justify-start gap-x-2"
                )
              : "flex h-8 min-w-0 max-w-[180px] items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground data-[state=open]:bg-foreground/[0.07] data-[state=open]:text-foreground"
          }
        >
          {onAuto ? (
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ProviderLogo
              provider={currentProvider}
              className="h-3.5 w-3.5"
            />
          )}
          <span className="truncate">{label}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={variant === "button" ? "start" : "end"}
        // Below the button when there is room; it flips above when not.
        side="bottom"
        className="w-72"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed?.();
        }}
      >
        {opened ? (
          // On a narrow screen: one provider's models, in place of the list.
          <>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                setDrill(null);
              }}
              className={item}
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-medium">
                {opened.name}
              </span>
            </DropdownMenuItem>
            <div className="max-h-80 overflow-y-auto">{opened.models}</div>
          </>
        ) : (
          <>
            <DropdownMenuLabel className={heading}>
              Included · counts as AI usage
            </DropdownMenuLabel>
            {status.openRouter ? (
              <>
                <DropdownMenuItem
                  onSelect={() => choose(AUTO)}
                  className={item}
                >
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">Auto</span>
                  <span className={multiplier}>×{AUTO_MODEL.multiplier}</span>
                  {onAuto && <Check className={check} />}
                </DropdownMenuItem>
                {groups.filter((group) => !group.own).map(providerRow)}
              </>
            ) : (
              included.map((model) => (
                <DropdownMenuItem
                  key={model.id}
                  onSelect={() => choose(model.id)}
                  className={item}
                >
                  <ProviderLogo provider={includedProvider(model.id)} />
                  <span className="min-w-0 flex-1 truncate">{model.name}</span>
                  {!usingOwn && <Check className={check} />}
                </DropdownMenuItem>
              ))
            )}

            {providers.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className={heading}>
                  Your own keys · not counted as usage
                </DropdownMenuLabel>
                {groups.filter((group) => group.own).map(providerRow)}
              </>
            )}
          </>
        )}

        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs leading-relaxed text-muted-foreground">
          {usingOwn
            ? `Messages are billed to your ${BYOK_PROVIDERS[usingOwn.provider].name} account.`
            : `A model with a higher multiplier (×) uses your daily limit faster. ${usage.percentLeft}% left today.`}
        </p>
        {providers.length === 0 && status.byokAvailable && (
          <p className="px-2 pb-1.5 text-xs text-muted-foreground">
            Have your own API key?{" "}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openSettings("byok");
              }}
              className="font-medium text-foreground underline-offset-2 hover:underline"
            >
              Add it in Settings
            </button>
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
