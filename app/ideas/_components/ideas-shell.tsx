import Link from "next/link";
import { ThemeToggle } from "@/app/(marketing)/_components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";

// The parts of /ideas that need no data: the bar, the title and the
// description. loading.tsx and the page both render this frame, so a click
// on a link to /ideas shows it at once and nothing moves when the ideas
// arrive.

export const barLink =
  "rounded-md px-2 py-1 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60";

/** Stands in for "Sign in" / "Open NotePal" until the session is read. */
export const AccountLinkSkeleton = () => (
  <Skeleton className="mx-2 h-4 w-14 rounded" />
);

export function IdeasShell({
  account,
  children,
}: {
  /** The link on the right of the bar, which depends on the session. */
  account: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-10 flex h-11 shrink-0 items-center justify-between bg-background px-3">
        <Link
          href="/"
          className="rounded-md px-1.5 py-1 text-sm font-semibold tracking-tight outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          NotePal
        </Link>
        <div className="flex items-center gap-x-1">
          {account}
          <ThemeToggle className="h-7 w-7" />
        </div>
      </header>

      <main className="flex flex-1 justify-center">
        <div className="w-full min-w-0 max-w-3xl px-4 pb-24 sm:px-12">
          <h1 className="break-words pt-12 text-[32px] font-bold leading-[1.2] tracking-[-0.01em] sm:text-[40px] md:pt-16">
            Feature requests
          </h1>
          <p className="pb-8 pt-3 text-sm text-muted-foreground">
            Ideas for NotePal from the people who use it. Upvote the ones you
            want, or submit your own.
          </p>
          {children}
        </div>
      </main>
    </>
  );
}

// Widths of the status chips and of each row's title and description, so
// the outline looks like a list and not a grid.
const CHIPS = ["w-[38px]", "w-[56px]", "w-[72px]", "w-[94px]", "w-[56px]", "w-[76px]"];
const ROWS = [
  { title: "w-3/5", lines: ["w-full", "w-2/3"] },
  { title: "w-2/5", lines: ["w-11/12"] },
  { title: "w-1/2", lines: ["w-full", "w-1/3"] },
  { title: "w-2/3", lines: ["w-4/5"] },
  { title: "w-1/3", lines: ["w-full", "w-1/2"] },
  { title: "w-1/2", lines: ["w-3/4"] },
];

/**
 * The outline of IdeasBoard while the ideas are read: the search box and
 * the submit button, the status chips and the sort, and six rows. Each piece
 * has the height of what replaces it.
 */
export function IdeasBoardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading ideas"
    >
      <div className="flex flex-col gap-y-3">
        <div className="flex items-center gap-x-2">
          <Skeleton className="h-9 min-w-0 flex-1" />
          <Skeleton className="h-9 w-[149px] shrink-0" />
        </div>
        <div className="flex h-8 items-center justify-between gap-x-3">
          <div className="flex min-w-0 gap-0.5 overflow-hidden">
            {CHIPS.map((width, chip) => (
              <Skeleton
                key={chip}
                className={`h-7 shrink-0 ${width}`}
              />
            ))}
          </div>
          <Skeleton className="h-[30px] w-[95px] shrink-0 rounded-lg" />
        </div>
      </div>

      <ul className="mt-2 divide-y">
        {ROWS.map(({ title, lines }, row) => (
          <li
            key={row}
            className="flex gap-x-3 py-4 sm:gap-x-4"
          >
            <Skeleton className="h-[52px] w-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="flex h-[21px] items-center">
                <Skeleton className={`h-4 rounded ${title}`} />
              </div>
              <div className="mt-1">
                {lines.map((width, line) => (
                  <div
                    key={line}
                    className="flex h-[23px] items-center"
                  >
                    <Skeleton className={`h-3 rounded ${width}`} />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex h-5 items-center gap-x-2">
                <Skeleton className="h-5 w-11 rounded" />
                <Skeleton className="h-3 w-28 rounded" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
