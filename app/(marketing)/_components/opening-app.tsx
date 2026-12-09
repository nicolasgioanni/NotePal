"use client";

// util imports
import { createPortal } from "react-dom";

// next imports
import { useLinkStatus } from "next/link";

// ui imports
import Loading from "@/app/(main)/(routes)/loading";

/**
 * Goes inside an "Open NotePal" link. The app's pages are rendered on the
 * server, so until this page has finished prefetching the app (or always,
 * in development) a click has to wait for the server before anything
 * changes. This covers the page with the app's page skeleton for that
 * wait, so the click is answered at once. When the prefetch is ready the
 * app takes its place within a frame or two.
 */
export function OpeningApp() {
  const { pending } = useLinkStatus();
  if (!pending) return null;

  // In <body>: the bar's blur and the sections' reveal transform would
  // each make a fixed element fill them instead of the window.
  return createPortal(
    <div
      role="status"
      // The phone menu turns pointer events off for everything outside it.
      className="pointer-events-auto fixed inset-0 z-[100] bg-background"
      // A click here would otherwise reach the link and start over.
      onClick={(event) => event.stopPropagation()}
    >
      <span className="sr-only">Opening NotePal</span>
      <Loading />
    </div>,
    document.body
  );
}
