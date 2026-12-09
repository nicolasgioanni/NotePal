// The models NotePal AI can use. Shared by the server (which picks the model
// and counts the request's usage) and the browser (the model picker), so
// nothing here may import server-only code.

export type AiModel = {
  /** OpenRouter's id for the model. The part before the slash is its provider. */
  id: string;
  name: string;
  /**
   * Multiplies what a request counts for against the daily usage limit
   * (see usageUnits in lib/usage-config.ts): a model that costs more per
   * token uses the limit up faster.
   */
  multiplier: number;
};

/**
 * The included models, which NotePal pays for and which count as AI usage.
 * They are the low-cost ones on purpose: NotePal pays for them, anyone can
 * make an account, and a free top-tier model (Claude Opus, GPT-6.2 Sol) is
 * a reason to make many. Those are for people who bring their own key.
 * All of them support tool calling (the chat needs it) and structured
 * output (quizzes and grading need it), and answer fast enough for the
 * chat's time limit: a model that thinks for most of a minute before a
 * short answer (Gemini 4 Neon did) doesn't belong here. Ids are from
 * openrouter.ai/models.
 *
 * A model's multiplier is its list price next to the first model's, GPT-5.4
 * Mini ($0.75 per million input tokens): the price of its input tokens and
 * of its output tokens are each compared, averaged, and rounded. So an
 * account's daily limit is worth about the same in model costs whichever
 * model it is used on. List prices on 2026-12-07, per
 * million tokens in / out, are beside each model.
 */
export const CURATED_MODELS: AiModel[] = [
  { id: "openai/gpt-5.4-mini", name: "GPT-5.4 Mini", multiplier: 1 }, // $0.75 / $4.50
  { id: "openai/gpt-6-luna", name: "GPT-6 Luna", multiplier: 0.15 }, // $0.10 / $0.50
  { id: "openai/gpt-6.1-terra", name: "GPT-6.1 Terra", multiplier: 1.5 }, // $1 / $5
  { id: "anthropic/claude-haiku-5.5", name: "Claude Haiku 5.5", multiplier: 0.15 }, // $0.10 / $0.50
  { id: "google/gemini-3.8-flash", name: "Gemini 3.8 Flash", multiplier: 1 }, // $0.825 / $4.125
  { id: "deepseek/deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash", multiplier: 0.1 }, // $0.05 / $0.48
];

/** The companies behind the included models, in the order the menu lists them. */
export const MODEL_PROVIDERS: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  deepseek: "DeepSeek",
};

export const DEFAULT_MODEL = CURATED_MODELS[0];

/**
 * "Auto": the app picks the model. It is what an account uses until a model
 * is chosen (the saved choice is then ""). It picks a fast, low-cost model,
 * but counts as x1 whichever one that is: Auto has a multiplier of its own,
 * not the one of the model behind it.
 */
export const AUTO = "";
export const AUTO_MODEL: AiModel = {
  ...CURATED_MODELS.find((model) => model.id === "openai/gpt-6-luna")!,
  multiplier: 1,
};

/**
 * The included model a saved choice stands for: Auto's pick when nothing
 * is chosen (or the choice is a model of a provider whose key is gone),
 * otherwise the curated model with that id.
 */
export const includedModel = (choice: string) =>
  CURATED_MODELS.find((model) => model.id === choice) ?? AUTO_MODEL;

/** The curated model with this id, or the default one. */
export const curatedModel = (id: unknown) =>
  CURATED_MODELS.find((model) => model.id === id) ?? DEFAULT_MODEL;

/**
 * The providers a user can bring their own API key for. With a key saved,
 * that provider's models can be chosen, requests for them go straight to the
 * provider on the user's account, and they don't count as AI usage.
 */
export const BYOK_PROVIDERS = {
  openai: {
    name: "OpenAI",
    placeholder: "sk-...",
    keyPattern: /^sk-[A-Za-z0-9_-]{20,250}$/,
    keysUrl: "https://platform.openai.com/api-keys",
  },
  anthropic: {
    name: "Anthropic",
    placeholder: "sk-ant-...",
    keyPattern: /^sk-ant-[A-Za-z0-9_-]{20,250}$/,
    keysUrl: "https://console.anthropic.com/settings/keys",
  },
  google: {
    name: "Google Gemini",
    placeholder: "AIza...",
    keyPattern: /^[A-Za-z0-9_-]{20,120}$/,
    keysUrl: "https://aistudio.google.com/apikey",
  },
} as const;

export type ByokProvider = keyof typeof BYOK_PROVIDERS;

export const BYOK_PROVIDER_IDS = Object.keys(BYOK_PROVIDERS) as ByokProvider[];

/**
 * A model reached with the user's own key is saved as "<provider>:<model>",
 * e.g. "anthropic:claude-opus-5-5". (An included model is saved as its
 * OpenRouter id, which has a slash and no colon prefix.)
 */
export const parseOwnModel = (
  value: unknown
): { provider: ByokProvider; model: string } | null => {
  if (typeof value !== "string") return null;
  const match = value.match(/^(openai|anthropic|google):([A-Za-z0-9._-]{1,100})$/);
  return match ? { provider: match[1] as ByokProvider, model: match[2] } : null;
};

export const ownModelId = (provider: ByokProvider, model: string) =>
  `${provider}:${model}`;

/** What the settings dialog and the model picker know about the user's AI. */
export type AiStatus = {
  /** False when the server has no OpenRouter key: one included model. */
  openRouter: boolean;
  /** That one model's id (OPENAI_MODEL), used when `openRouter` is false. */
  defaultModel: string;
  /** Whether keys can be saved (the server has an encryption secret). */
  byokAvailable: boolean;
  /** The user's saved keys: the last 4 characters of each. */
  keys: Partial<Record<ByokProvider, { last4: string }>>;
};

/** One model a provider offers, for the picker. */
export type ProviderModel = { id: string; name: string };
