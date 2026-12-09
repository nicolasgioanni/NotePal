import Link from "next/link";
import { ChevronRight, Info, TriangleAlert } from "lucide-react";

// The blocks an article is built from besides text and code: numbered
// steps, a note set apart from the text, and links shown as cards. Their
// look is in docs.css.

/** Things to do in order. Each step can hold text, lists and code. */
export const Steps = ({ children }: { children: React.ReactNode }) => (
  <ol className="docs-steps">{children}</ol>
);

export const Step = ({ children }: { children: React.ReactNode }) => (
  <li>{children}</li>
);

/**
 * Something worth knowing that isn't part of the main line of the text.
 * "warning" is for what can lose data or access.
 */
export function Callout({
  kind = "note",
  children,
}: {
  kind?: "note" | "warning";
  children: React.ReactNode;
}) {
  const Icon = kind === "warning" ? TriangleAlert : Info;
  return (
    <aside
      data-kind={kind}
      className="docs-callout"
    >
      <Icon aria-hidden />
      <div>{children}</div>
    </aside>
  );
}

/** Links to other pages, each with a line about what is there. */
export const Cards = ({ children }: { children: React.ReactNode }) => (
  <ul className="not-prose my-5 grid gap-3 sm:grid-cols-2">{children}</ul>
);

export const Card = ({
  href,
  title,
  children,
}: {
  href: string;
  title: string;
  children: React.ReactNode;
}) => (
  <li className="relative rounded-lg border px-4 py-3.5 transition-colors focus-within:ring-2 focus-within:ring-ring/60 hover:bg-foreground/[0.03]">
    {/* The link covers the whole card. */}
    <Link
      href={href}
      className="text-sm font-semibold text-foreground outline-none after:absolute after:inset-0"
    >
      {title}
    </Link>
    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
      {children}
    </p>
  </li>
);

/**
 * Something most readers can skip (another way to do a step, a fix for a
 * problem): a line that opens to show the rest.
 */
export const Details = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <details className="docs-details">
    <summary>
      <ChevronRight aria-hidden />
      <span data-title>{title}</span>
    </summary>
    <div>{children}</div>
  </details>
);
