import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/app/(marketing)/_components/theme-toggle";
import "../docs/docs.css";
import "./guides.css";

export const metadata: Metadata = {
  title: { default: "NotePal Guides", template: "%s · NotePal Guides" },
  description:
    "How to use NotePal: write and organize notes, study with flashcards and quizzes, ask NotePal AI, and share or connect your notes.",
};

const barLink =
  "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60";

/**
 * The guides: public pages on how to use the app, with no session. A bar
 * like the docs' (without search or tabs), then the hub or one guide.
 */
export default function GuidesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="guides min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="flex h-16 items-center justify-between gap-3 px-5 md:px-8">
          <div className="flex shrink-0 items-center gap-1.5 text-[15px] tracking-tight">
            <Link
              href="/"
              className="rounded-md py-1 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              NotePal
            </Link>
            <Link
              href="/guides"
              className="rounded-md py-1 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Guides
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href="/docs"
              className={`${barLink} hidden sm:block`}
            >
              API and MCP docs
            </Link>
            {/* /dashboard sends signed-out visitors to the login page. */}
            <Link
              href="/dashboard"
              className={barLink}
            >
              Open NotePal
            </Link>
            <ThemeToggle className="h-8 w-8" />
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}
