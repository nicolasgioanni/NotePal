"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "notepal-sidebar-collapsed";

// The ids of the collapsed sidebar sections. One list outside React, so the
// desktop sidebar and the mobile sheet agree, and in localStorage for the
// next visit. Sections not in it are open.
let collapsed: string[] | null = null;
const listeners = new Set<() => void>();

const read = () => {
  if (collapsed === null) {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
      collapsed = Array.isArray(saved) ? saved.map(String) : [];
    } catch {
      collapsed = [];
    }
  }
  return collapsed;
};

const toggle = (id: string) => {
  const current = read();
  collapsed = current.includes(id)
    ? current.filter((other) => other !== id)
    : [...current, id];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(collapsed));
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

/**
 * Whether a sidebar section is collapsed, and a function that flips it. Only
 * clicking the section's heading changes it; it stays that way after a
 * reload. Every section starts open.
 */
export const useSectionCollapsed = (id: string): [boolean, () => void] => [
  useSyncExternalStore(
    subscribe,
    () => read().includes(id),
    () => false
  ),
  () => toggle(id),
];
