"use client";

import { useState } from "react";
import { EmojiPicker } from "frimousse";
import { Loader2, Search, Shuffle } from "lucide-react";
import { isEmojiIcon } from "@/lib/icon";

// The inside of the icon picker. Loaded on demand by icon-picker.tsx, so
// frimousse is never part of a page's own JavaScript.

const COLUMNS = 9;
const RECENT_KEY = "notepal:recent-emoji";

/** A spread of everyday emoji for "Random" (all of them old enough to render everywhere). */
const RANDOM = Array.from(
  "😀😎🤓🥳🤔😴🤖👻👋👍🙌💪🧠👀🐶🐱🦊🐼🐸🐙🦋🐝🦉🐢🌱🌵🌲🌸🌻🍀🍄🌍🌙⭐🔥🌈⚡🌊🍎🍋🍓🍉🍕🍔🍩🍪☕🍵⚽🏀🎾🎯🎲🎮🎨🎬🎧🎸🎹🚀🚲🚗⛵🏠💡🔑🔒🔬🔭🧪🧬💊📚📖📝📌📎📅📈📊📦💼💻📱📷🎁🏆🎓💎🧩🧭⏰🔔💬💭🧡💙💚💛💜✅❓✨🎉"
).filter(isEmojiIcon);

const readRecent = (): string[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter(isEmojiIcon).slice(0, COLUMNS)
      : [];
  } catch {
    return [];
  }
};

const saveRecent = (recent: string[]) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // Storage can be full or blocked; "Recent" just won't persist.
  }
};

const emojiButton =
  "emoji h-8 w-8 rounded-md text-[20px] outline-none hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07] data-[active]:bg-foreground/[0.07]";
const headerButton =
  "flex h-6 items-center gap-x-1 rounded px-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07] focus-visible:text-foreground";
const sectionLabel =
  "bg-popover px-1.5 pb-1 pt-2 text-xs font-medium text-muted-foreground";

interface EmojiPanelProps {
  /** Whether the item has an icon now, i.e. whether "Remove" makes sense. */
  hasIcon: boolean;
  /** `keepOpen` is set for "Random", which can be pressed again. */
  onSelect: (icon: string | null, keepOpen?: boolean) => void;
}

export default function EmojiPanel({ hasIcon, onSelect }: EmojiPanelProps) {
  const [search, setSearch] = useState("");
  const [recent, setRecent] = useState(readRecent);

  const pick = (emoji: string) => {
    const next = [emoji, ...recent.filter((e) => e !== emoji)].slice(
      0,
      COLUMNS
    );
    setRecent(next);
    saveRecent(next);
    onSelect(emoji);
  };

  return (
    <EmojiPicker.Root
      columns={COLUMNS}
      onEmojiSelect={({ emoji }) => pick(emoji)}
      className="isolate flex h-[376px] w-full flex-col"
    >
      <div className="flex items-center justify-between px-3 pt-2">
        <span className="text-xs font-medium text-muted-foreground">Emoji</span>
        <div className="flex items-center gap-x-0.5">
          <button
            type="button"
            className={headerButton}
            onClick={() =>
              onSelect(RANDOM[Math.floor(Math.random() * RANDOM.length)], true)
            }
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random
          </button>
          {hasIcon && (
            <button
              type="button"
              className={headerButton}
              onClick={() => onSelect(null)}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="relative mx-3 mb-1 mt-1.5">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <EmojiPicker.Search
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search emoji..."
          aria-label="Search emoji"
          className="h-7 w-full appearance-none rounded-md bg-foreground/[0.045] pl-7 pr-2 text-sm outline-none ring-1 ring-inset ring-foreground/10 placeholder:text-muted-foreground focus-visible:ring-ring/60"
        />
      </div>

      {recent.length > 0 && !search && (
        <div className="px-1.5">
          <div className={sectionLabel}>Recent</div>
          <div className="flex px-1.5">
            {recent.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={emoji}
                className={emojiButton}
                onClick={() => pick(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      <EmojiPicker.Viewport className="relative min-h-0 flex-1 outline-none">
        <EmojiPicker.Loading className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground motion-reduce:animate-none" />
        </EmojiPicker.Loading>
        <EmojiPicker.Empty className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          No emoji found
        </EmojiPicker.Empty>
        <EmojiPicker.List
          className="select-none pb-1.5"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div
                {...props}
                className={`mx-1.5 ${sectionLabel}`}
              >
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div
                {...props}
                className="scroll-my-1.5 px-3"
              >
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button
                {...props}
                className={emojiButton}
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </EmojiPicker.Viewport>

      <div className="flex h-9 shrink-0 items-center gap-x-2 border-t border-border px-3 text-xs text-muted-foreground">
        <EmojiPicker.ActiveEmoji>
          {({ emoji }) =>
            emoji ? (
              <>
                <span className="emoji text-base">{emoji.emoji}</span>
                <span className="min-w-0 flex-1 truncate">{emoji.label}</span>
              </>
            ) : (
              <span className="min-w-0 flex-1 truncate">Pick an emoji</span>
            )
          }
        </EmojiPicker.ActiveEmoji>
        <EmojiPicker.SkinToneSelector
          aria-label="Change skin tone"
          title="Skin tone"
          className="emoji h-6 w-6 shrink-0 rounded text-base outline-none hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07]"
        />
      </div>
    </EmojiPicker.Root>
  );
}
