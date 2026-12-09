"use client";

import { useEffect } from "react";

/**
 * Glides to in-page sections when their links are clicked. Done here rather
 * than with `scroll-behavior: smooth` on <html>, which would also apply to
 * every route change in the app. Skipped for reduced motion and for the
 * skip link, which has to move focus the normal way.
 */
export function SmoothAnchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      const link = event.target.closest('a[href^="#"]:not([href="#content"])');
      const id = link?.getAttribute("href")?.slice(1);
      const section = id ? document.getElementById(id) : null;
      if (!id || !section) return;

      event.preventDefault();
      section.scrollIntoView({ behavior: "smooth" });
      window.history.pushState(null, "", `#${id}`);
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
