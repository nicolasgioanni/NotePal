import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/app/(marketing)/_components/theme-toggle";
import { DocsAsk } from "./_components/ask-panel";
import { DocsSearch, SearchButtons } from "./_components/search";
import { DocsSidebar, DocsTabs } from "./_components/sidebar";
import { PAGES, TABS } from "./_components/tabs";
import { docsUrls } from "./_components/urls";
import "./docs.css";

export const metadata: Metadata = {
  title: { default: "NotePal Docs", template: "%s · NotePal Docs" },
  description:
    "How to use the NotePal API and MCP server: API keys, AI usage, models and every endpoint.",
};

/**
 * The docs: public, no session. Served at /docs, and at the root of
 * docs.<domain> (see proxy.ts). A header with search and Ask AI (a chat
 * that opens on the right), tabs, and the current tab's pages on the left. What goes beside them is up to the
 * page: an article with its headings, or an endpoint with its examples.
 */
export default async function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { app } = docsUrls();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="flex h-16 items-center justify-between gap-3 px-5 md:px-8">
          <Link
            href="/docs"
            className="shrink-0 rounded-md py-1 text-[15px] font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            NotePal{" "}
            <span className="font-normal text-muted-foreground">Docs</span>
          </Link>
          <SearchButtons />
          <div className="flex shrink-0 items-center gap-1">
            <a
              href={`${app}/dashboard`}
              className="hidden rounded-md px-2.5 py-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 sm:block"
            >
              Open NotePal
            </a>
            <ThemeToggle className="h-8 w-8" />
          </div>
        </div>
        <DocsTabs tabs={TABS} />
      </header>

      <div className="docs-body md:flex">
        <DocsSidebar tabs={TABS} />
        {children}
      </div>
      <DocsSearch pages={PAGES} />
      <DocsAsk />
    </div>
  );
}
