import Link from "next/link";
import { ChevronLeft, ChevronRight, Link2 } from "lucide-react";
import { CopyPage } from "./copy-page";
import { slug } from "./nav";
import { placeOf } from "./tabs";

/**
 * The top of every docs page: the sidebar section it is listed under, its
 * title with "Copy page" beside it, and one sentence saying what it covers.
 */
export function PageHeader({
  section,
  title,
  lead,
}: {
  section?: string;
  title: string;
  lead?: React.ReactNode;
}) {
  return (
    <header className="not-prose mb-8">
      {section && (
        <p className="text-sm font-medium text-muted-foreground">{section}</p>
      )}
      <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <h1 className="min-w-0 text-3xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <div
          data-copy-skip
          className="pt-1"
        >
          <CopyPage />
        </div>
      </div>
      {lead && (
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{lead}</p>
      )}
    </header>
  );
}

/** The bottom of every docs page: the pages before and after it in its tab. */
export function PageNav({ href }: { href: string }) {
  const { previous, next } = placeOf(href);
  if (!previous && !next) return null;

  const link =
    "group flex min-w-0 max-w-[48%] flex-col gap-0.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/60";
  const direction =
    "flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-foreground";

  return (
    <nav
      aria-label="Previous and next page"
      data-copy-skip
      className="not-prose mt-14 flex justify-between gap-4 border-t pt-6"
    >
      {previous ? (
        <Link
          href={previous.href}
          className={link}
        >
          <span className="truncate text-sm font-medium text-foreground">
            {previous.label}
          </span>
          <span className={direction}>
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link
          href={next.href}
          className={`${link} items-end text-right`}
        >
          <span className="max-w-full truncate text-sm font-medium text-foreground">
            {next.label}
          </span>
          <span className={direction}>
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}
    </nav>
  );
}

/**
 * An article page of the docs. `href` is the page's own address: where it
 * is listed in the sidebar gives the name above the title and the links at
 * the bottom.
 */
export function DocPage({
  href,
  title,
  lead,
  children,
}: {
  href: string;
  title: string;
  lead: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <PageHeader
        section={placeOf(href).section}
        title={title}
        lead={lead}
      />
      {children}
      <PageNav href={href} />
    </>
  );
}

/**
 * A section heading. Its id (from its text) is what "On this page" links
 * to; the heading is itself a link to that id, to copy or share.
 */
function Heading({ as: Tag, children }: { as: "h2" | "h3"; children: string }) {
  const id = slug(children);
  return (
    <Tag
      id={id}
      className="docs-heading"
    >
      <a href={`#${id}`}>
        {children}
        <Link2 aria-hidden />
      </a>
    </Tag>
  );
}

export const H2 = ({ children }: { children: string }) => (
  <Heading as="h2">{children}</Heading>
);

export const H3 = ({ children }: { children: string }) => (
  <Heading as="h3">{children}</Heading>
);
