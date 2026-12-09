"use client";

import { Home, MessageCircle } from "lucide-react";
import type { SidebarTab } from "@/hooks/use-sidebar-tab";

const tabs = [
  { value: "home", label: "Home", icon: Home },
  { value: "chat", label: "Chat", icon: MessageCircle },
] as const;

interface SidebarTabsProps {
  value: SidebarTab;
  onChange: (tab: SidebarTab) => void;
}

/** Home / Chat switch at the top of the sidebar; the active one is a pill. */
export const SidebarTabs = ({ value, onChange }: SidebarTabsProps) => (
  <div
    role="tablist"
    aria-label="Sidebar"
    className="flex gap-1"
  >
    {tabs.map(({ value: tab, label, icon: Icon }) => (
      <button
        key={tab}
        role="tab"
        aria-selected={value === tab}
        onClick={() => onChange(tab)}
        className="flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] aria-selected:bg-foreground/[0.08] aria-selected:text-foreground"
      >
        <Icon className="h-4 w-4" />
        {label}
      </button>
    ))}
  </div>
);
