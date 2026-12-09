"use client";

import { useEffect, useRef, useState } from "react";

import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { ImperativePanelHandle } from "react-resizable-panels";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "./_sidebar/sidebar";
import {
  hideSidebarPeekSoon,
  showSidebarPeek,
  useSidebar,
} from "@/hooks/use-sidebar";

/** The floating sidebar's width, and how far past it the pointer can go
    before it hides. */
const PEEK_WIDTH = 270;
const PEEK_MARGIN = 48;
import { useGettingStartedStore } from "@/hooks/use-getting-started";

interface MainViewProps {
  defaultNavCollapsed?: boolean;
  defaultChatCollapsed?: boolean;
  navCollapsedSize: number;
  children: React.ReactNode;
}

export function MainView({ children }: MainViewProps) {
  const { collapsed, peek, animating, fromPeek, setCollapsed } = useSidebar();

  // Whether it has floated over the page since it was last closed.
  const [peeked, setPeeked] = useState(false);
  if (peeked !== (collapsed && (peek || peeked))) {
    setPeeked(collapsed && (peek || peeked));
  }

  // The open sidebar's share of the window. While it slides open or closed
  // its content keeps that width, so it's uncovered instead of reflowing.
  const [size, setSize] = useState(18);
  const width = `max(200px, ${size}vw)`;

  const navRef = useRef<ImperativePanelHandle>(null);

  // The panel follows the store: the button that opens a closed sidebar is
  // in each page's top bar.
  useEffect(() => {
    const panel = navRef.current;
    if (!panel || panel.isCollapsed() === collapsed) return;
    if (collapsed) panel.collapse();
    else panel.expand();
  }, [collapsed]);

  // The floating sidebar stays while the pointer is anywhere on the left of
  // the window, up to a margin past it, so the gap between the menu button
  // and the sidebar or a slip off its edge doesn't hide it.
  useEffect(() => {
    if (!peek) return;
    const onMove = (e: MouseEvent) => {
      if (e.clientX > PEEK_WIDTH + PEEK_MARGIN) hideSidebarPeekSoon();
      else showSidebarPeek();
    };
    const root = document.documentElement;
    document.addEventListener("mousemove", onMove);
    root.addEventListener("mouseleave", hideSidebarPeekSoon);
    return () => {
      document.removeEventListener("mousemove", onMove);
      root.removeEventListener("mouseleave", hideSidebarPeekSoon);
    };
  }, [peek]);

  // "Show me" in the checklist can point at something in the sidebar.
  useEffect(
    () =>
      useGettingStartedStore.subscribe(({ coach }, before) => {
        if (coach && coach !== before.coach && coach.inSidebar) {
          useSidebar.getState().setCollapsed(false);
        }
      }),
    []
  );

  // Closed and at rest, the sidebar is out of the layout: hidden, or floating
  // over the page.
  const floating = collapsed && !animating;
  // Opening from floating over the page: it's already in view, so it grows
  // into place while the page moves over.
  const docking = !collapsed && animating && fromPeek;

  return (
    <TooltipProvider delayDuration={400}>
      <ResizablePanelGroup
        direction="horizontal"
        className="h-full items-stretch"
      >
        <ResizablePanel
          ref={navRef}
          defaultSize={18}
          collapsible
          minSize={12}
          maxSize={30}
          onCollapse={() => setCollapsed(true)}
          onExpand={() => setCollapsed(false)}
          onResize={(next) => {
            if (next > 0) setSize(next);
          }}
          className={cn(
            "group/navbar bg-sidebar",
            collapsed ? "min-w-0" : "min-w-[200px]",
            // Only while it opens or closes, so dragging its edge isn't slowed.
            animating &&
              "transition-[flex-grow,min-width] duration-200 ease-in-out",
            // Hidden on phones with CSS, not from the media query hook: the
            // hook can't know the width on the server, and the sidebar
            // would be missing from the first paint, then push the page over.
            "max-md:hidden"
          )}
        >
          {/* Closed, the same sidebar floats over the page while the pointer
              is on the left edge or on the top bar's menu button. */}
          <div
            data-sidebar-peek={floating ? "" : undefined}
            style={animating ? { width } : undefined}
            className={cn(
              "h-full",
              (floating || docking) &&
                "fixed left-0 z-40 h-auto overflow-hidden bg-sidebar",
              floating &&
                "bottom-8 top-14 w-[270px] rounded-r-xl border border-l-0 shadow-xl",
              // It slides in and out when the pointer shows and hides it, but
              // not when the sidebar has just finished closing.
              floating &&
                (peek || peeked) &&
                "transition-[transform,opacity,visibility] duration-200 ease-out",
              floating && !peek && "invisible -translate-x-full opacity-0",
              docking && "bottom-0 top-0 transition-all duration-200 ease-in-out"
            )}
          >
            <Sidebar
              isCollapsed={floating}
              onToggleSidebar={() => setCollapsed(!collapsed)}
            />
          </div>
          {floating && (
            <div
              className="fixed inset-y-0 left-0 z-30 w-2"
              onMouseEnter={showSidebarPeek}
            />
          )}
        </ResizablePanel>
        <ResizableHandle
          className={cn("max-md:hidden", collapsed && "hidden")}
        />
        <ResizablePanel
          defaultSize={82}
          // In step with the sidebar, or the page would jump as it starts.
          className={cn(
            animating && "transition-[flex-grow] duration-200 ease-in-out"
          )}
        >
          {children}
        </ResizablePanel>
      </ResizablePanelGroup>
    </TooltipProvider>
  );
}
