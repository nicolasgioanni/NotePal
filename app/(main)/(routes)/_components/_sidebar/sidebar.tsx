import { SidebarControl } from "./sidebar-control";
import { SidebarNav } from "./sidebar-nav";
import { GettingStartedCard } from "@/components/getting-started/getting-started-card";
import { DemoNotice } from "./demo-notice";
import { TrashButton } from "./trash-button";
import { UsageRow } from "./usage-row";

interface SidebarProps {
  /** Closed: this is the sidebar floating over the page. */
  isCollapsed: boolean;
  onToggleSidebar: () => void;
}

export function Sidebar({ isCollapsed, onToggleSidebar }: SidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-2 pt-2">
        <SidebarControl
          isCollapsed={isCollapsed}
          onToggleSidebar={onToggleSidebar}
        />
      </div>
      <SidebarNav />
      <div className="px-2 pb-2">
        <TrashButton />
        <UsageRow />
      </div>
      <GettingStartedCard className="px-2 pb-2" />
      <div className="px-2 pb-2">
        <DemoNotice />
      </div>
    </div>
  );
}
