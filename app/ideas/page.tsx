import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import { ideaUser, listIdeas, viewerOf } from "@/lib/ideas-store";
import { IdeasBoard } from "./_components/ideas-board";
import {
  AccountLinkSkeleton,
  IdeasBoardSkeleton,
  IdeasShell,
  barLink,
} from "./_components/ideas-shell";

// Feature requests: public, no sign-in needed to read. The ideas are read on
// the server with the Admin SDK on every request (the session cookie makes
// the page dynamic) and only their public fields are sent to the browser.
// Posting and voting need an account, which can be a demo account.
//
// The bar, title and description need no data, so they are sent first and
// the two parts that do (the link in the bar and the list) stream in behind
// <Suspense>. loading.tsx is the same frame, which the router prefetches.

const description =
  "Ideas for NotePal from the people who use it. Browse them, upvote the ones you want and submit your own.";

export const metadata: Metadata = {
  title: "Feature requests | NotePal",
  description,
  openGraph: {
    type: "website",
    siteName: "NotePal",
    title: "Feature requests | NotePal",
    description,
  },
  twitter: { card: "summary", title: "Feature requests | NotePal", description },
};

/** One read of the session per request, shared by the bar and the list. */
const viewer = cache(ideaUser);

async function AccountLink() {
  const { signedIn } = viewerOf(await viewer());
  return signedIn ? (
    <Link
      href="/dashboard"
      className={barLink}
    >
      Open NotePal
    </Link>
  ) : (
    <Link
      href="/login?next=/ideas"
      className={barLink}
    >
      Sign in
    </Link>
  );
}

/** The ideas this visitor may see, and when they were read. */
const load = async () => {
  const user = await viewer();
  const ideas = await listIdeas(user);
  return { ideas, viewer: viewerOf(user), loadedAt: Date.now() };
};

async function Board() {
  const { ideas, viewer, loadedAt } = await load();
  return (
    <IdeasBoard
      initialIdeas={ideas}
      loadedAt={loadedAt}
      viewer={viewer}
    />
  );
}

export default function IdeasPage() {
  return (
    <IdeasShell
      account={
        <Suspense fallback={<AccountLinkSkeleton />}>
          <AccountLink />
        </Suspense>
      }
    >
      <Suspense fallback={<IdeasBoardSkeleton />}>
        <Board />
      </Suspense>
    </IdeasShell>
  );
}
