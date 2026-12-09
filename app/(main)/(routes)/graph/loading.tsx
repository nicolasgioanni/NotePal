import { Waypoints } from "lucide-react";
import { PageTopbar } from "../_components/page-topbar";
import { GraphSkeleton } from "./_components/graph-skeleton";

// Shown while the Graph page is on its way: the page's own frame rather than
// the app's generic page skeleton (a title and lines of text).
export default function Loading() {
  return (
    <div className="flex h-full w-full flex-col">
      <PageTopbar
        icon={<Waypoints />}
        title="Graph"
      />
      <div className="min-h-0 flex-1">
        <GraphSkeleton />
      </div>
    </div>
  );
}
