import { ChevronsLeft } from "lucide-react";

import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

import { ProfileDropdown } from "./profile-dropdown";

interface SidebarControlProps {
  isCollapsed: boolean;
  onToggleSidebar: () => void;
}

export function SidebarControl({
  isCollapsed,
  onToggleSidebar,
}: SidebarControlProps) {
  return (
    <div className="flex items-center gap-x-1">
      <ProfileDropdown />

      {/* Floating over the page, the top bar's menu button opens it. */}
      {!isCollapsed && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition hover:bg-foreground/[0.07] hover:text-foreground group-hover/navbar:opacity-100"
              onClick={onToggleSidebar}
            >
              <ChevronsLeft className="h-[18px] w-[18px]" />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Close sidebar</p>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
