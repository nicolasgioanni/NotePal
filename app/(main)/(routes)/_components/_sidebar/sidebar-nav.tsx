"use client";

import { cn } from "@/lib/utils";
import { useScrollFade } from "@/hooks/use-scroll-fade";
import { useSidebarTab } from "@/hooks/use-sidebar-tab";
import { ChatList } from "./chat-list";
import { SidebarActions } from "./sidebar-actions";
import { SidebarContent } from "./sidebar-content";
import { SidebarTabs } from "./sidebar-tabs";

/**
 * Everything in the sidebar below the workspace switcher: the Home / Chat
 * tabs and the selected tab's rows. Shared by the desktop sidebar and the
 * mobile sheet. Fills the rest of a flex column and scrolls its lists.
 */
export const SidebarNav = ({ className }: { className?: string }) => {
  const [tab, setTab] = useSidebarTab();
  const { ref: fadeRef } = useScrollFade();

  // Both tabs stay mounted (one hidden), so switching back finds the page
  // tree as it was left, with the same folders open.
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div className="mt-1.5 px-2">
        <SidebarTabs
          value={tab}
          onChange={setTab}
        />
      </div>
      <div
        role="tabpanel"
        className={cn("flex min-h-0 flex-1 flex-col", tab !== "home" && "hidden")}
      >
        <div className="mt-2 px-2">
          <SidebarActions />
        </div>
        <div
          ref={fadeRef}
          // Found by the tree to scroll while dragging (see sidebar-dnd.tsx).
          data-sidebar-scroll
          className="min-h-0 flex-1 overflow-y-auto px-2 py-4"
        >
          <SidebarContent />
        </div>
      </div>
      <div
        role="tabpanel"
        className={cn("flex min-h-0 flex-1 flex-col", tab !== "chat" && "hidden")}
      >
        <ChatList />
      </div>
    </div>
  );
};
