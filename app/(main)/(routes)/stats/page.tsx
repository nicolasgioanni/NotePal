import { ChartNoAxesColumn } from "lucide-react";
import { PageTopbar } from "../_components/page-topbar";
import { StatsBody } from "./_components/stats-body";

export default function StatsPage() {
  return (
    <div className="h-full w-full overflow-y-auto">
      <PageTopbar
        icon={<ChartNoAxesColumn />}
        title="Study stats"
      />
      <div className="page-container">
        <h1 className="text-[32px] font-bold leading-tight tracking-[-0.01em]">
          Study stats
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your study streak, daily activity and quiz scores.
        </p>
        <StatsBody />
      </div>
    </div>
  );
}
