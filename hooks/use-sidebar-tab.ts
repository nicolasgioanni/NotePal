"use client";

import { useEffect } from "react";
import { create } from "zustand";

export type SidebarTab = "home" | "chat";

const STORAGE_KEY = "notepal-sidebar-tab";

// One store, so the desktop sidebar and the mobile sheet agree. `tab` stays
// null until the saved choice has been read in the browser.
const useStore = create<{ tab: SidebarTab | null }>(() => ({ tab: null }));

const save = (tab: SidebarTab) => {
  useStore.setState({ tab });
  try {
    window.localStorage.setItem(STORAGE_KEY, tab);
  } catch {
    // Private mode etc.: the choice just won't outlive the page.
  }
};

/**
 * Which sidebar tab is showing. Only clicking a tab changes it: the choice
 * is remembered in localStorage and never follows the page you're on, so
 * opening a chat from the Home tab, or reloading there, stays on Home.
 */
export const useSidebarTab = (): [SidebarTab, (tab: SidebarTab) => void] => {
  const stored = useStore((state) => state.tab);

  useEffect(() => {
    if (useStore.getState().tab !== null) return;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {}
    useStore.setState({ tab: saved === "chat" ? "chat" : "home" });
  }, []);

  return [stored ?? "home", save];
};
