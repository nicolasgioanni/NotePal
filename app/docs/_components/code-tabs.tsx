"use client";

import { useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

type Tab = { label: string; lang: string; code: string; html: string };

const CHANGE_EVENT = "docs:code-tab";
const storageKey = (name: string) => `docs:code-tab:${name}`;

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
};
const read = (name: string) => {
  try {
    return localStorage.getItem(storageKey(name));
  } catch {
    return null;
  }
};

/**
 * The browser half of CodeGroup: the tab bar and which version is shown.
 * Every version is in the page, already highlighted; the ones not shown
 * are hidden and marked data-docs-alt so search, Ask AI and "Copy page"
 * read only the first.
 */
export function CodeTabs({
  tabs,
  remember,
  label,
}: {
  tabs: Tab[];
  remember?: string;
  label: string;
}) {
  // A remembered choice (say, JavaScript over cURL) applies to every block
  // with the same name, on this page and the next.
  const remembered = useSyncExternalStore(
    subscribe,
    () => (remember ? read(remember) : null),
    () => null
  );
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = remember ? remembered : picked;
  const current = tabs.find((tab) => tab.label === chosen) ?? tabs[0];

  const choose = (tab: Tab) => {
    setPicked(tab.label);
    if (!remember) return;
    try {
      localStorage.setItem(storageKey(remember), tab.label);
    } catch {}
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return (
    <div className="not-prose my-4 overflow-hidden rounded-lg border bg-muted/40">
      <div
        data-copy-skip
        className="flex h-9 items-stretch justify-between border-b pl-2 pr-1.5"
      >
        <div
          role="tablist"
          aria-label={label}
          className="scrollbar-none flex min-w-0 overflow-x-auto"
        >
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={tab === current}
              onClick={() => choose(tab)}
              className={cn(
                "-mb-px shrink-0 border-b-2 px-1.5 text-xs font-medium outline-none transition-colors focus-visible:text-foreground",
                tab === current
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center">
          <CopyButton text={current.code} />
        </div>
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.label}
          role="tabpanel"
          aria-label={tab.label}
          hidden={tab !== current}
          data-lang={tab.lang}
          {...(tab !== tabs[0] && { "data-docs-alt": "" })}
          className="docs-code overflow-x-auto px-3.5 py-3 text-[13px] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: tab.html }}
        />
      ))}
    </div>
  );
}
