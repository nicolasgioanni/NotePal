import { Skeleton } from "@/components/ui/skeleton";

// Shown immediately when navigating between pages in the app (the sidebar
// stays put). Also lets Next prefetch these dynamic routes up to this point.
// The landing page shows it too, while "Open NotePal" waits for the server
// (see OpeningApp).
export default function Loading() {
  return (
    <div className="page-container mt-11 flex flex-col gap-y-5">
      <Skeleton className="h-10 w-1/2 rounded-lg" />
      <Skeleton className="h-5 w-full rounded" />
      <Skeleton className="h-5 w-5/6 rounded" />
      <Skeleton className="h-5 w-2/3 rounded" />
    </div>
  );
}
