import Link from "next/link";
import { ThemeToggle } from "@/app/(marketing)/_components/theme-toggle";

/**
 * Frame around a published note, deck or quiz: no sidebar and no session, just a slim bar
 * with the NotePal name and a small footer.
 */
export default function PublishedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-10 flex h-11 shrink-0 items-center justify-between bg-background px-3">
        <Link
          href="/"
          className="rounded-md px-1.5 py-1 text-sm font-semibold tracking-tight outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          NotePal
        </Link>
        <ThemeToggle className="h-7 w-7" />
      </header>

      <main className="flex flex-1 justify-center">{children}</main>

      <footer className="flex justify-center px-6 pb-8 pt-16">
        <Link
          href="/"
          className="rounded-md px-2 py-1 text-xs text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Made with <span className="font-semibold">NotePal</span>
        </Link>
      </footer>
    </div>
  );
}
