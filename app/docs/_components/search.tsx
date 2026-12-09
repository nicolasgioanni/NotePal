"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, FileText, Search, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { openDocsAsk } from "./ask-panel";

type Entry = {
  href: string;
  /** The page's title. */
  page: string;
  /** The section's heading (the page's title for its opening text). */
  title: string;
  text: string;
};

/**
 * The search index: every docs page, fetched once and cut into its
 * sections. Built from the pages as they are served, so it can't go stale.
 */
let index: Promise<Entry[]> | null = null;
const loadIndex = (pages: string[]) =>
  (index ??= Promise.all(
    pages.map(async (page) => {
      const response = await fetch(page);
      if (!response.ok) return [];
      const html = new DOMParser().parseFromString(await response.text(), "text/html");
      const content = html.querySelector(".docs-content");
      if (!content) return [];

      const pageTitle = content.querySelector("h1")?.textContent ?? "";
      const entries: Entry[] = [{ href: page, page: pageTitle, title: pageTitle, text: "" }];
      // Read the text, but not the page's controls (copy buttons, tab
      // bars, previous/next) or the code tabs that aren't the first.
      const walker = html.createTreeWalker(content, NodeFilter.SHOW_ALL, (node) =>
        node instanceof Element && node.matches("[data-copy-skip], [data-docs-alt]")
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT
      );
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node instanceof HTMLElement) {
          if (node.matches("h2[id], h3[id], details[id]")) {
            const title =
              node.querySelector("[data-title]")?.textContent ?? node.textContent ?? "";
            entries.push({
              href: `${page}#${node.id}`,
              page: pageTitle,
              title: node.tagName === "DETAILS" ? title : (node.textContent ?? ""),
              text: "",
            });
          }
        } else if (node.nodeType === Node.TEXT_NODE) {
          entries[entries.length - 1].text += ` ${node.textContent}`;
        }
      }
      return entries.map((entry) => ({
        ...entry,
        text: entry.text.replace(/\s+/g, " ").trim(),
      }));
    })
  ).then((pages) => pages.flat()));

/** The sections that contain every word of the query, best first. */
const search = (entries: Entry[], query: string) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return entries
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const text = entry.text.toLowerCase();
      let score = 0;
      for (const word of words) {
        if (title.includes(word)) score += 5;
        else if (text.includes(word)) score += 1;
        else return null;
      }
      const at = Math.max(0, text.indexOf(words[0]) - 40);
      return {
        entry,
        score,
        snippet: (at > 0 ? "…" : "") + entry.text.slice(at, at + 130).trim(),
      };
    })
    .filter((hit) => hit !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
};

// The header's button lives in the server-rendered layout; it opens the
// dialog through this event.
const OPEN_EVENT = "docs:open-search";
export const openDocsSearch = () =>
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));

/** The header's "Search" and "Ask AI" buttons. */
export function SearchButtons() {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <button
        type="button"
        onClick={() => openDocsSearch()}
        className="flex h-9 min-w-0 items-center gap-2 rounded-full border bg-muted/40 px-3 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60 sm:w-64"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="hidden flex-1 truncate text-left sm:block">Search...</span>
        <kbd className="hidden font-sans text-xs sm:block">⌘K</kbd>
      </button>
      <button
        type="button"
        onClick={() => openDocsAsk()}
        className="flex h-9 shrink-0 items-center gap-2 rounded-full border bg-muted/40 px-3 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <Sparkles className="h-4 w-4 shrink-0" />
        <span className="hidden sm:block">Ask AI</span>
        <kbd className="hidden font-sans text-xs lg:block">⌘I</kbd>
      </button>
    </div>
  );
}

/**
 * The search dialog (⌘K): type to find a section of the docs. Its last row
 * hands what was typed to Ask AI, which answers in the panel on the right
 * (ask-panel.tsx).
 */
export function DocsSearch({ pages }: { pages: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const show = () => {
      setOpen(true);
      loadIndex(pages)
        .then(setEntries)
        .catch(() => {});
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
    // The list of pages never changes while the site is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    setOpen(false);
    setQuery("");
    setSelected(0);
  };

  const hits = search(entries, query);
  // The last row offers to ask the AI what was typed.
  const rows = query.trim() ? hits.length + 1 : 0;

  const go = (href: string) => {
    close();
    router.push(href);
  };
  const ask = () => {
    const question = query;
    close();
    openDocsAsk(question);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (rows === 0) return;
      event.preventDefault();
      setSelected((selected + (event.key === "ArrowDown" ? 1 : -1) + rows) % rows);
    } else if (event.key === "Enter" && rows > 0) {
      event.preventDefault();
      if (selected < hits.length) go(hits[selected].entry.href);
      else ask();
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="top-[12%] flex max-h-[76vh] w-[calc(100vw-2rem)] max-w-xl translate-y-0 flex-col gap-0 overflow-hidden p-0 [&>button]:hidden"
      >
        <DialogTitle className="sr-only">Search the docs</DialogTitle>

        <div className="flex items-center gap-2.5 border-b px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value.slice(0, 300));
              setSelected(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search the docs"
            aria-label="Search"
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {!query.trim() ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Search every page of the docs, or ask the AI a question.
            </p>
          ) : (
            <ul>
              {hits.map(({ entry, snippet }, row) => (
                <li key={entry.href}>
                  <button
                    type="button"
                    onClick={() => go(entry.href)}
                    onMouseEnter={() => setSelected(row)}
                    className={cn(
                      "flex w-full gap-3 rounded-md px-3 py-2 text-left outline-none",
                      row === selected && "bg-foreground/[0.055]"
                    )}
                  >
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {entry.title}
                        {entry.title !== entry.page && (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            · {entry.page}
                          </span>
                        )}
                      </span>
                      {snippet && (
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                          {snippet}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
              {hits.length === 0 && (
                <li className="px-3 py-2 text-sm text-muted-foreground">
                  No pages match.
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={ask}
                  onMouseEnter={() => setSelected(hits.length)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm outline-none",
                    selected === hits.length && "bg-foreground/[0.055]"
                  )}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">
                    Ask AI: <span className="font-medium">{query}</span>
                  </span>
                  <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </button>
              </li>
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
