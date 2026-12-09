"use client";

import { useCallback, useState } from "react";

interface ScrollFadeOptions {
  /** The direction the element scrolls in. */
  axis?: "x" | "y";
  /** How long the fade is at its longest: any CSS length. */
  size?: string;
}

/**
 * Fades the content of a scrolling element out at the edges that have more
 * content beyond them, instead of cutting it with a hard line. Put `ref` on
 * the element that scrolls. There is no fade at an edge the content is
 * scrolled all the way to, or when nothing overflows.
 *
 * The fade grows with the distance scrolled (up to `size`), so it comes in
 * without a jump and needs no transition. `hidden` says which edges have
 * content beyond them, for callers that show something else there too.
 */
export function useScrollFade<T extends HTMLElement = HTMLDivElement>({
  axis = "y",
  size = "20px",
}: ScrollFadeOptions = {}) {
  const [hidden, setHidden] = useState({ start: false, end: false });

  // A ref callback, so it starts over when the element is mounted again.
  const ref = useCallback(
    (el: T | null) => {
      if (!el) return;
      const vertical = axis === "y";
      let applied = "";

      const update = () => {
        const offset = vertical ? el.scrollTop : el.scrollLeft;
        const room = vertical
          ? el.scrollHeight - el.clientHeight
          : el.scrollWidth - el.clientWidth;
        // Whole pixels, and under one doesn't count: sizes can be fractions.
        const before = Math.max(0, Math.floor(offset));
        const after = Math.max(0, Math.floor(room - offset));
        // The scrollbar is painted by the same element. It gets a strip of
        // its own in the mask so it stays fully visible.
        const bar = vertical
          ? el.offsetWidth - el.clientWidth
          : el.offsetHeight - el.clientHeight;

        const mask =
          before === 0 && after === 0
            ? ""
            : `linear-gradient(to ${vertical ? "bottom" : "right"}, ` +
              `transparent, #000 min(${before}px, ${size}), ` +
              `#000 calc(100% - min(${after}px, ${size})), transparent)`;
        // Written to the element directly: scrolling doesn't re-render.
        const next = `${mask}|${bar}`;
        if (next !== applied) {
          applied = next;
          const { style } = el;
          if (mask && bar > 0) {
            style.maskImage = `${mask}, linear-gradient(#000, #000)`;
            style.maskSize = vertical
              ? `calc(100% - ${bar}px) 100%, ${bar}px 100%`
              : `100% calc(100% - ${bar}px), 100% ${bar}px`;
            style.maskPosition = vertical ? "0 0, 100% 0" : "0 0, 0 100%";
            style.maskRepeat = "no-repeat";
          } else {
            style.maskImage = mask;
            style.maskSize = style.maskPosition = style.maskRepeat = "";
          }
        }

        const start = before > 0;
        const end = after > 0;
        setHidden((was) =>
          was.start === start && was.end === end ? was : { start, end }
        );
      };

      // Fires once when it starts watching, then when the element or its
      // content changes size (a window resize, a folder opening, rows
      // arriving). The content is the children, which can come and go.
      const resizes = new ResizeObserver(update);
      const watch = () => {
        resizes.disconnect();
        resizes.observe(el);
        for (const child of el.children) resizes.observe(child);
      };
      const children = new MutationObserver(() => {
        watch();
        update();
      });
      watch();
      children.observe(el, { childList: true });
      el.addEventListener("scroll", update, { passive: true });

      return () => {
        resizes.disconnect();
        children.disconnect();
        el.removeEventListener("scroll", update);
        const { style } = el;
        style.maskImage =
          style.maskSize =
          style.maskPosition =
          style.maskRepeat =
            "";
      };
    },
    [axis, size]
  );

  return { ref, hidden };
}
