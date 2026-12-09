import "server-only";

import { operations } from "@/lib/api/openapi";
import {
  docsPath,
  endpointAnchor,
  GUIDES_TAB,
  MCP_TAB,
  pagesOf,
  tabOf,
  type DocsTab,
} from "./nav";

// The docs' tabs with the API reference's sidebar filled in from the
// OpenAPI operations, so a new endpoint appears in the sidebar, the search
// and the previous/next links without being listed anywhere else.

const tags = [...new Set(operations.map((operation) => operation.tag))];

const API_TAB: DocsTab = {
  id: "api",
  label: "API reference",
  href: "/docs/api",
  sections: [
    { title: "NotePal API", links: [{ href: "/docs/api", label: "Overview" }] },
    {
      title: "Endpoints",
      links: [],
      groups: tags.map((tag) => ({
        title: tag,
        links: operations
          .filter((operation) => operation.tag === tag)
          .map(({ method, path, summary }) => ({
            href: `/docs/api/${endpointAnchor(method, path)}`,
            label: summary,
            method,
          })),
      })),
    },
  ],
};

export const TABS = [GUIDES_TAB, API_TAB, MCP_TAB];

/** Every page of the docs. */
export const PAGES = TABS.flatMap(pagesOf).map((page) => page.href);

/**
 * Where a page sits in its tab: the sidebar section it is listed under,
 * and the pages before and after it.
 */
export const placeOf = (href: string) => {
  const path = docsPath(href);
  const pages = pagesOf(TABS.find((tab) => tab.id === tabOf(path)) ?? TABS[0]);
  const at = pages.findIndex((page) => page.href === path);
  return {
    section: pages[at]?.section,
    previous: at > 0 ? pages[at - 1] : undefined,
    next: at >= 0 ? pages[at + 1] : undefined,
  };
};
