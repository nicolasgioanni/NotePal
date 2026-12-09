import {
  AccountLinkSkeleton,
  IdeasBoardSkeleton,
  IdeasShell,
} from "./_components/ideas-shell";

// Shown the moment a link to /ideas is clicked. The page is dynamic (it
// reads the session), so without this file the router has nothing to
// prefetch and waits for the server before it shows anything.
export default function Loading() {
  return (
    <IdeasShell account={<AccountLinkSkeleton />}>
      <IdeasBoardSkeleton />
    </IdeasShell>
  );
}
