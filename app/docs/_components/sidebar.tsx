"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { docsPath, pagesOf, tabOf, type DocsLink, type DocsTab } from "./nav";

export const METHOD_COLORS: Record<string, string> = {
  get: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  post: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  patch: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  delete: "bg-red-500/15 text-red-700 dark:text-red-400",
};

export const MethodBadge = ({
  method,
  className,
}: {
  method: string;
  className?: string;
}) => (
  <span
    className={cn(
      "inline-flex shrink-0 items-center justify-center rounded px-1.5 font-mono text-[10px] font-semibold uppercase leading-[18px]",
      METHOD_COLORS[method],
      className
    )}
  >
    {(method === "delete" ? "del" : method).toUpperCase()}
  </span>
);

/** The tabs under the header: Guides, API reference, MCP. */
export function DocsTabs({ tabs }: { tabs: DocsTab[] }) {
  const current = tabOf(usePathname());
  return (
    <nav
      aria-label="Sections of the docs"
      className="scrollbar-none flex gap-6 overflow-x-auto px-5 md:px-8"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === current ? "page" : undefined}
          className={cn(
            "-mb-px shrink-0 border-b-2 pb-2.5 pt-1 text-sm font-medium outline-none transition-colors focus-visible:text-foreground",
            tab.id === current
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** A name in the sidebar that opens and closes the pages under it. */
function SidebarGroup({
  title,
  holdsCurrent,
  children,
}: {
  title: string;
  holdsCurrent: boolean;
  children: React.ReactNode;
}) {
  // Open while it holds the page being read, unless it was opened or
  // closed by hand.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? holdsCurrent;
  const setOpen = setChosen;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "nav-row justify-between font-normal",
          holdsCurrent && "text-foreground"
        )}
      >
        <span className="truncate">{title}</span>
        <ChevronRight
          className={cn("!h-3.5 !w-3.5 transition-transform", open && "rotate-90")}
        />
      </button>
      {open && <ul className="ml-2 flex flex-col gap-px pb-1">{children}</ul>}
    </li>
  );
}

/**
 * The current tab's pages, in sections. A column beside the text on wide
 * screens; on phones it folds into a row at the top of the page that names
 * the section and the page and opens the list.
 */
export function DocsSidebar({ tabs }: { tabs: DocsTab[] }) {
  const pathname = docsPath(usePathname());
  const tab = tabs.find((item) => item.id === tabOf(pathname)) ?? tabs[0];
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => href === pathname;
  const current = pagesOf(tab).find((page) => isActive(page.href));

  const row = (link: DocsLink) => (
    <li key={link.href}>
      <Link
        href={link.href}
        onClick={() => setOpen(false)}
        aria-current={isActive(link.href) ? "page" : undefined}
        data-active={isActive(link.href)}
        // Top-aligned so a label that wraps keeps its badge on the first
        // line; the padding centers a one-line label in the 30px row.
        className="nav-row items-start py-[5px] font-normal data-[active=true]:font-medium"
      >
        {link.method && (
          <MethodBadge
            method={link.method}
            className="mt-px w-9"
          />
        )}
        <span className="min-w-0 break-words">{link.label}</span>
      </Link>
    </li>
  );

  const sections = (
    <div className="flex flex-col divide-y">
      {tab.sections.map((section) => (
        <div
          key={section.title}
          className="py-5 first:pt-0 last:pb-0"
        >
          <p className="px-2 pb-1.5 text-xs font-semibold text-foreground">
            {section.title}
          </p>
          <ul className="flex flex-col gap-px">
            {section.links.map(row)}
            {section.groups?.map((group) => (
              <SidebarGroup
                // (A new key forgets the choice when the page moves in or out.)
                key={`${group.title}:${group.links.some((link) => isActive(link.href))}`}
                title={group.title}
                holdsCurrent={group.links.some((link) => isActive(link.href))}
              >
                {group.links.map(row)}
              </SidebarGroup>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="border-b px-5 py-2 md:hidden">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center gap-1.5 rounded-md py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {current && (
            <>
              <span className="shrink-0 text-muted-foreground">{current.section}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </>
          )}
          <span className="min-w-0 flex-1 truncate text-left font-medium">
            {current?.label ?? tab.label}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </button>
        {open && <div className="pb-3 pt-2">{sections}</div>}
      </div>
      <aside className="sticky top-[6.5rem] hidden h-[calc(100vh-6.5rem)] w-64 shrink-0 overflow-y-auto border-r px-3 py-6 md:block">
        {sections}
      </aside>
    </>
  );
}
