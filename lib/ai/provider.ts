import "server-only";

import OpenAI from "openai";
import { DEFAULT_MODEL } from "@/lib/ai/models";
import { getOpenAI, OPENAI_MODEL } from "@/lib/openai";

// Where chat and generation calls go when the app pays for them. With
// OPENROUTER_API_KEY set they go through OpenRouter, which speaks OpenAI's
// API, so the same SDK is used with another base URL. Without it they go to
// OpenAI as before. Speech to text stays on OpenAI either way (lib/openai.ts).
// (Calls made with a user's own key are set up in lib/ai/access.ts.)

export const OPENROUTER_URL = "https://openrouter.ai/api/v1";

/** Google's OpenAI-compatible endpoint for Gemini. */
export const GOOGLE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/";

export const openRouterEnabled = () => !!process.env.OPENROUTER_API_KEY;

let shared: OpenAI | null = null;

/** The client paid for by the app, and the model it uses by default. */
export const sharedProvider = () => {
  if (!openRouterEnabled()) {
    return { client: getOpenAI(), defaultModel: OPENAI_MODEL };
  }
  shared ??= new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: OPENROUTER_URL,
    // Optional: OpenRouter attributes usage to the app with these.
    defaultHeaders: {
      "HTTP-Referer": process.env.APP_URL || "https://mynotepal.ai",
      "X-OpenRouter-Title": "NotePal",
    },
  });
  return { client: shared, defaultModel: DEFAULT_MODEL.id };
};
