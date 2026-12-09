import OpenAI from "openai";

// gpt-3.5-turbo was shut down by OpenAI on 2026-10-23. Override with
// OPENAI_MODEL if this one is ever retired too.
export const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";

// Speech to text for recorded lectures.
export const OPENAI_TRANSCRIBE_MODEL =
  process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe";

let client: OpenAI | null = null;

// Created lazily so a missing key fails the AI request, not every import.
export function getOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY environment variable.");
  }
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}
