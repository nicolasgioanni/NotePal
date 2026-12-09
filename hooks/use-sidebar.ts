"use client";

import { create } from "zustand";

/** How long the sidebar takes to open or close, in ms. */
export const SIDEBAR_ANIMATION = 200;

interface SidebarStore {
  /** The desktop sidebar is closed: it takes no room beside the page. */
  collapsed: boolean;
  /** While closed, it's shown floating over the page (pointer on the left
      edge or on the top bar's menu button). */
  peek: boolean;
  /** It is sliding open or closed right now. */
  animating: boolean;
  /** It is opening from floating over the page, so it's already in view. */
  fromPeek: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

let hideTimer: ReturnType<typeof setTimeout> | undefined;
let animationTimer: ReturnType<typeof setTimeout> | undefined;
let closedAt = 0;

const cancelHide = () => {
  clearTimeout(hideTimer);
  hideTimer = undefined;
};

export const useSidebar = create<SidebarStore>((set, get) => ({
  collapsed: false,
  peek: false,
  animating: false,
  fromPeek: false,
  setCollapsed: (collapsed) => {
    const before = get();
    if (before.collapsed === collapsed) return;
    cancelHide();
    closedAt = collapsed ? Date.now() : 0;
    set({
      collapsed,
      peek: false,
      animating: true,
      fromPeek: !collapsed && before.peek,
    });
    clearTimeout(animationTimer);
    animationTimer = setTimeout(
      () => set({ animating: false, fromPeek: false }),
      SIDEBAR_ANIMATION + 20
    );
  },
}));

/**
 * Shows the closed sidebar over the page. Not right after it was closed: the
 * page slides over as it closes, which moves the menu button under the
 * pointer. The pointer has to leave and come back.
 */
export const showSidebarPeek = () => {
  cancelHide();
  if (Date.now() - closedAt < SIDEBAR_ANIMATION + 200) return;
  if (useSidebar.getState().collapsed) useSidebar.setState({ peek: true });
};

// A menu opened from the floating sidebar, or a row being renamed in it.
const BUSY =
  '[data-sidebar-peek] [aria-haspopup][data-state="open"], [data-sidebar-peek] input:focus, [role="menu"]';

/** Hides it again shortly after the pointer has left, unless it comes back. */
export const hideSidebarPeekSoon = () => {
  if (hideTimer) return;
  hideTimer = setTimeout(() => {
    hideTimer = undefined;
    if (document.querySelector(BUSY)) hideSidebarPeekSoon();
    else useSidebar.setState({ peek: false });
  }, 100);
};
