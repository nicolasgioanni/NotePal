// The shape of the docs: tabs across the top, and in each tab a sidebar of
// sections with pages. Plain data, so both the server layout and the
// browser (sidebar, search) can use it.

export type DocsLink = {
  href: string;
  label: string;
  /** API reference only: the endpoint's HTTP method, shown as a badge. */
  method?: string;
};

/** Pages under a name that opens and closes, e.g. one resource's endpoints. */
export type DocsGroup = { title: string; links: DocsLink[] };

export type DocsSection = {
  title: string;
  links: DocsLink[];
  /** Listed after the links. */
  groups?: DocsGroup[];
};

export type DocsTab = {
  id: "guides" | "api" | "mcp";
  label: string;
  href: string;
  sections: DocsSection[];
};

export const GUIDES_TAB: DocsTab = {
  id: "guides",
  label: "Guides",
  href: "/docs",
  sections: [
    {
      title: "NotePal API",
      links: [
        { href: "/docs", label: "Quickstart" },
        { href: "/docs/authentication", label: "Authentication" },
        { href: "/docs/errors", label: "Errors and pagination" },
      ],
    },
    {
      title: "NotePal AI",
      links: [
        { href: "/docs/usage", label: "AI usage and rate limits" },
        { href: "/docs/models", label: "Models and your own keys" },
      ],
    },
  ],
};

export const MCP_TAB: DocsTab = {
  id: "mcp",
  label: "MCP",
  href: "/docs/mcp",
  sections: [
    {
      title: "NotePal MCP",
      links: [
        { href: "/docs/mcp", label: "Overview" },
        { href: "/docs/mcp/clients", label: "Connect a client" },
      ],
    },
    {
      title: "Reference",
      links: [
        { href: "/docs/mcp/tools", label: "Tools and limits" },
        { href: "/docs/mcp/authorization", label: "How sign-in works" },
      ],
    },
  ],
};

/** A tab's pages in the order the sidebar lists them, each with the name
 * it is listed under. */
export const pagesOf = (tab: DocsTab) =>
  tab.sections.flatMap((section) => [
    ...section.links.map((link) => ({ ...link, section: section.title })),
    ...(section.groups ?? []).flatMap((group) =>
      group.links.map((link) => ({ ...link, section: group.title }))
    ),
  ]);

/** The pages that are not endpoints of the API reference. */
export const ARTICLE_PAGES = [
  ...pagesOf(GUIDES_TAB),
  { href: "/docs/api", label: "API reference" },
  ...pagesOf(MCP_TAB),
].map((link) => link.href);

/** The id of the tab a path belongs to. Works with or without "/docs". */
export const tabOf = (pathname: string): DocsTab["id"] => {
  const path = docsPath(pathname);
  if (path === "/docs/api" || path.startsWith("/docs/api/")) return "api";
  if (path === "/docs/mcp" || path.startsWith("/docs/mcp/")) return "mcp";
  return "guides";
};

/** On docs.<domain> the address has no /docs in front; this puts it back. */
export const docsPath = (pathname: string) => {
  const path = pathname.replace(/\/$/, "") || "/";
  return path.startsWith("/docs") ? path : `/docs${path === "/" ? "" : path}`;
};

/** An endpoint's name in addresses: /docs/api/post-notes. */
export const endpointAnchor = (method: string, path: string) =>
  `${method}-${path.replace(/[^a-z]+/gi, "-").replace(/^-|-$/g, "")}`;

/** A heading's text as an id for links. */
export const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
