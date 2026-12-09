"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "notepal-chat-collapsed";

// The note layout is mounted again for every note, so whether its chat panel
// is closed lives here, outside it, and in localStorage for the next visit.
let collapsed: boolean | null = null;
const listeners = new Set<() => void>();

const read = () => {
  if (collapsed === null) {
    try {
      collapsed = window.localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      collapsed = false;
    }
  }
  return collapsed;
};

const save = (value: boolean) => {
  if (value === collapsed) return;
  collapsed = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Private mode etc.: the choice just won't outlive the page.
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const noChange = () => () => {};

/**
 * Whether the chat panel beside a note is closed. Only closing or opening it
 * changes this: it stays as it was left when another note is opened, and
 * after a reload.
 *
 * `ready` is false while a server-rendered page is hydrating, when the saved
 * choice hasn't been read yet and the panel is still in its default state.
 */
export const useChatCollapsed = () => ({
  collapsed: useSyncExternalStore(subscribe, read, () => false),
  ready: useSyncExternalStore(noChange, () => true, () => false),
  setCollapsed: save,
});
