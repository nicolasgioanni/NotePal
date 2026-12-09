"use client";

import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { formatReset, useUsage } from "@/hooks/use-usage";
import { AUTO_MODEL } from "@/lib/ai/models";
import {
  DAILY_USAGE,
  LECTURE_AUDIO_USAGE,
  OUTPUT_WEIGHT,
  percentText,
  usageUnits,
} from "@/lib/usage-config";
import { AI_LANGUAGES, GENERATE_COUNTS } from "@/lib/settings";
import { ModelRow } from "./byok-section";
import { SectionTitle, SettingRow, SettingSelect } from "./setting-row";

// What each feature typically uses: the tokens of an ordinary request (a
// note of a page or two), counted on Auto, as a share of the account's
// daily limit. The paragraph under the list says how usage is worked out.
const FEATURES = [
  {
    name: "AI chat",
    description:
      "Ask about anything in your workspace. It can read your notes and create notes, decks and quizzes.",
    per: "a message",
    tokens: { input: 8_000, output: 300 },
  },
  {
    name: "Chat with a note",
    description:
      "Ask questions in the panel beside a note. It reads that note for every answer and can use your other notes.",
    per: "a message",
    tokens: { input: 4_000, output: 300 },
  },
  {
    name: "Ask AI in the editor",
    description:
      "Select text to improve, shorten, lengthen or fix it, or continue writing.",
    per: "a request",
    tokens: { input: 300, output: 100 },
  },
  {
    name: "Flashcards and quizzes",
    description: "Generate a deck or a quiz from a note or from any topic.",
    per: "a deck or quiz",
    tokens: { input: 1_200, output: 1_300 },
  },
  {
    name: "Quiz answers",
    description:
      "Ask why an answer is right or wrong, and have short written answers graded.",
    per: "a message or answer",
    tokens: { input: 2_000, output: 300 },
  },
  {
    name: "Lecture notes",
    description:
      "Record a lecture or upload audio. It is transcribed and written up as a note.",
    per: "per 5 minutes of audio, plus the note",
    units: LECTURE_AUDIO_USAGE,
  },
  {
    name: "PDF clean-up",
    description: "Tidy the text of an imported PDF into Markdown.",
    per: "a file",
    tokens: { input: 3_000, output: 3_000 },
  },
];

/** How much of today's limit is left, as a number and a bar, and the reset time. */
function UsageLeft() {
  const { percentLeft, resetsAt, isLoaded } = useUsage();

  return (
    <div className="mb-8 rounded-lg border px-3.5 py-3">
      <div className="flex items-baseline justify-between gap-x-4">
        <p className="text-sm text-foreground">
          <span className="text-2xl font-semibold tabular-nums">
            {isLoaded ? `${percentLeft}%` : "–"}
          </span>{" "}
          of today&apos;s AI usage left
        </p>
        <p className="shrink-0 text-xs text-muted-foreground">
          Resets at {formatReset(resetsAt)}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="AI usage left today"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentLeft}
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width]"
          style={{ width: `${isLoaded ? percentLeft : 0}%` }}
        />
      </div>
    </div>
  );
}

const countOptions = (unit: string) =>
  GENERATE_COUNTS.map((count) => ({
    value: count,
    label: count === 0 ? "Auto" : `${count} ${unit}`,
  }));

export function AISection() {
  const { settings } = useSettings();
  const update = useUpdateSettings();

  return (
    <div>
      <SectionTitle>AI usage</SectionTitle>
      <UsageLeft />

      <SectionTitle>What counts as usage</SectionTitle>
      <ul className="flex flex-col divide-y rounded-lg border">
        {FEATURES.map((feature) => (
          <li
            key={feature.name}
            className="flex flex-col gap-x-6 gap-y-1 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-sm text-foreground">{feature.name}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              About{" "}
              {percentText(
                feature.units ??
                  usageUnits(feature.tokens!, AUTO_MODEL.multiplier),
                DAILY_USAGE
              )}{" "}
              {feature.per}
            </span>
          </li>
        ))}
      </ul>
      <p className="pb-2 pt-3 text-xs leading-relaxed text-muted-foreground">
        There are no credits to count. What a request uses follows the text
        the model reads (your message, the notes sent with it, and each
        search or note it goes through) and the text it writes, which counts{" "}
        {OUTPUT_WEIGHT} times as much. Long notes and long answers use more,
        and so does a model with a higher multiplier. The amounts above are
        for an ordinary request on Auto.
      </p>
      <p className="pb-8 text-xs leading-relaxed text-muted-foreground">
        Every AI feature counts toward one daily limit, which starts at 100%
        and resets every day at 00:00 UTC. At 0% the AI features pause until
        the reset, and everything else keeps working.
      </p>

      <ModelRow />

      <SectionTitle>Answers and study sets</SectionTitle>
      <SettingRow
        title="Answer language"
        description="The language for chat answers, flashcards and quizzes. Auto matches your note or question."
      >
        <SettingSelect
          label="Answer language"
          value={settings.aiLanguage}
          onChange={(aiLanguage) => update({ aiLanguage })}
          options={AI_LANGUAGES.map((language) => ({
            value: language,
            label: language === "auto" ? "Auto" : language,
          }))}
        />
      </SettingRow>
      <SettingRow
        title="Flashcards per deck"
        description="How many cards a new deck starts with. You can still change it each time."
      >
        <SettingSelect
          label="Flashcards per deck"
          value={settings.flashcardCount}
          onChange={(flashcardCount) => update({ flashcardCount })}
          options={countOptions("cards")}
        />
      </SettingRow>
      <SettingRow
        title="Questions per quiz"
        description="How many questions a new quiz starts with."
      >
        <SettingSelect
          label="Questions per quiz"
          value={settings.questionCount}
          onChange={(questionCount) => update({ questionCount })}
          options={countOptions("questions")}
        />
      </SettingRow>
    </div>
  );
}
