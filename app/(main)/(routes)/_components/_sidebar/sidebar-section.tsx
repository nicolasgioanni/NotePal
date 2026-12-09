"use client";

import { useId, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSectionCollapsed } from "@/hooks/use-sidebar-sections";
import { cn } from "@/lib/utils";

interface SidebarSectionProps {
  /** Names the section in the saved list of collapsed ones. */
  id: string;
  label: string;
  /** A button at the right of the heading, such as "+". */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * A group of sidebar rows under a heading. Clicking the heading collapses or
 * expands the rows. The rows stay mounted while hidden, so the page tree
 * keeps its open folders.
 */
export function SidebarSection({
  id,
  label,
  action,
  className,
  children,
}: SidebarSectionProps) {
  const [collapsed, toggle] = useSectionCollapsed(id);
  const contentId = useId();

  return (
    <div className={cn("flex flex-col gap-y-[3px]", className)}>
      <div className="group flex h-[30px] items-center justify-between gap-x-1 px-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={toggle}
              aria-expanded={!collapsed}
              aria-controls={contentId}
              className="section-label group/heading flex h-full min-w-0 flex-1 items-center gap-x-0.5 text-left outline-none transition-colors hover:text-foreground focus-visible:text-foreground"
            >
              <span className="truncate">{label}</span>
              {/* Shown on hover, and always while the section is collapsed. */}
              <ChevronRight
                className={cn(
                  "h-3.5 w-3.5 shrink-0 transition group-hover:opacity-100 group-focus-visible/heading:opacity-100 [@media(hover:none)]:opacity-100",
                  collapsed ? "opacity-100" : "rotate-90 opacity-0"
                )}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{collapsed ? "Expand" : "Collapse"}</p>
          </TooltipContent>
        </Tooltip>
        {action}
      </div>
      <div
        id={contentId}
        className={cn("flex flex-col gap-y-[3px]", collapsed && "hidden")}
      >
        {children}
      </div>
    </div>
  );
}
