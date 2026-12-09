"use client";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useEffect, useState } from "react";
import { ProfileDropdown } from "@/app/(main)/(routes)/_components/_sidebar/profile-dropdown";
import { SidebarNav } from "@/app/(main)/(routes)/_components/_sidebar/sidebar-nav";
import { usePathname } from "next/navigation";
import { GettingStartedCard } from "@/components/getting-started/getting-started-card";
import {
  useGettingStarted,
  useGettingStartedStore,
} from "@/hooks/use-getting-started";
import { GETTING_STARTED_ITEMS } from "@/lib/getting-started";
import { TrashButton } from "@/app/(main)/(routes)/_components/_sidebar/trash-button";
import { UsageRow } from "@/app/(main)/(routes)/_components/_sidebar/usage-row";
import { showSidebarPeek, useSidebar } from "@/hooks/use-sidebar";
import { cn } from "@/lib/utils";

/**
 * On desktop, while the sidebar is closed: pointing at this shows the sidebar
 * over the page, clicking it opens the sidebar again.
 */
const OpenSidebarButton = () => {
  const collapsed = useSidebar((store) => store.collapsed);
  const setCollapsed = useSidebar((store) => store.setCollapsed);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Open sidebar"
          onClick={() => setCollapsed(false)}
          onMouseEnter={showSidebarPeek}
          tabIndex={collapsed ? undefined : -1}
          // Always there, so it grows in and out with the sidebar and the
          // page name beside it moves over instead of jumping.
          className={cn(
            "flex h-7 shrink-0 items-center justify-center overflow-hidden rounded-md text-muted-foreground transition-[width,margin,opacity,visibility,background-color,color] duration-200 ease-in-out hover:bg-foreground/[0.07] hover:text-foreground max-md:hidden",
            collapsed ? "w-7" : "invisible -mr-1 w-0 opacity-0"
          )}
        >
          <Menu className="h-[18px] w-[18px] shrink-0" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">
        <p>Open sidebar</p>
      </TooltipContent>
    </Tooltip>
  );
};

/** The menu button at the start of every page's top bar. */
export const MobileSidebarButton = () => (
  <>
    <OpenSidebarButton />
    <MobileSheetButton />
  </>
);

const MobileSheetButton = () => {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  // The sheet is open only on the page it was opened from, so following a
  // link in it closes it, even when the next page reuses this component
  // (e.g. going from one chat to another).
  const pathname = usePathname();
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;
  const setOpen = (value: boolean) => setOpenedOn(value ? pathname : null);

  useEffect(() => {
    if (isDesktop) {
      setOpenedOn(null);
    }
  }, [isDesktop]);

  // "Show me" in the checklist points at something on the page, so the
  // sheet gets out of the way (unless what it points at is in the sheet).
  useEffect(
    () =>
      useGettingStartedStore.subscribe(({ coach }, before) => {
        if (!coach || coach === before.coach) return;
        if (!coach.inSidebar) setOpenedOn(null);
        // A tour step about something in the menu opens the menu.
        else if (coach.tour) setOpenedOn(window.location.pathname);
      }),
    []
  );

  // A dot on the button while the checklist in the sheet has items left.
  const { state } = useGettingStarted();
  const hasChecklist =
    !!state &&
    !state.dismissed &&
    state.completed.length < GETTING_STARTED_ITEMS.length;

  return (
    <div className="md:hidden">
      <Sheet
        open={open && !isDesktop}
        onOpenChange={setOpen}
      >
        <SheetTrigger asChild>
          <Button
            size="hug"
            variant="ghost"
            className="relative h-7 w-7 text-muted-foreground hover:bg-foreground/[0.07]"
          >
            <Menu className="h-[18px] w-[18px]" />
            {hasChecklist && (
              <span
                aria-hidden
                className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full border-2 border-background bg-brand"
              />
            )}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-[280px] bg-sidebar px-0 py-2 sm:max-w-full"
          showClose={false}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => e.preventDefault()}
          // Escape in a row's rename input cancels the rename, not the sheet.
          // The tour's Next / Back / Skip sit outside the sheet.
          onInteractOutside={(e) => {
            if ((e.target as Element | null)?.closest?.("[data-gs-tour]")) {
              e.preventDefault();
            }
          }}
          onEscapeKeyDown={(e) => {
            if ((e.target as Element | null)?.closest?.(".nav-row-input")) {
              e.preventDefault();
            }
          }}
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-full flex-col">
            {/* The close button sits in the header row so it centers with it. */}
            <div className="flex items-center gap-1 px-2">
              <ProfileDropdown />
              <SheetClose asChild>
                <Button
                  size="hug"
                  variant="ghost"
                  className="h-7 w-7 shrink-0 text-muted-foreground hover:bg-foreground/[0.07]"
                >
                  <X className="h-[18px] w-[18px]" />
                  <span className="sr-only">Close</span>
                </Button>
              </SheetClose>
            </div>
            <SidebarNav />
            <div className="px-2">
              <TrashButton />
              <UsageRow />
            </div>
            <GettingStartedCard
              side="top"
              className="px-2 pt-2"
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};
