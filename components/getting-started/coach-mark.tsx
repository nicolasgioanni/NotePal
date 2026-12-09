"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import {
  dismissCoach,
  endTour,
  stepTour,
  useGettingStartedStore,
  type Coach,
} from "@/hooks/use-getting-started";

/** How long to wait for the control to show up (the page may be loading). */
const WAIT_MS = 6000;
/** A tour step whose control isn't there is passed over sooner. */
const TOUR_WAIT_MS = 2500;
const GAP = 10;
const MARGIN = 12;
const BUBBLE_WIDTH = 280;
const TOUR_WIDTH = 320;

// The ring and the hint are tied to the control with CSS anchor positioning,
// so the browser moves them with it as the page scrolls. Moving them from
// script instead is always a frame or more behind the scroll; that is only
// done in browsers without anchor positioning.
const ANCHOR = "--gs-coach";
const canAnchor = () =>
  typeof CSS !== "undefined" && CSS.supports("anchor-name", ANCHOR);

/** Where the hint goes: under the control, over it, next to it, or on it. */
type Side = "below" | "above" | "beside" | "over";

type Placed = { coach: Coach; side: Side; width: number; radius: number };

const firstVisible = (selector: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(selector)).find(
    (element) => element.getClientRects().length > 0
  );

const sideFor = (rect: DOMRect, width: number, tour: boolean): Side => {
  const room = tour ? 190 : 110;
  // Under the control when there's room, otherwise above it.
  if (rect.bottom + GAP + room < window.innerHeight) return "below";
  if (rect.top > room) return "above";
  // A control too tall to sit under or over (the page tree): beside it,
  // or failing that, over its top.
  return rect.right + GAP + width < window.innerWidth ? "beside" : "over";
};

/** The hint's position as CSS that follows the anchor. */
const anchoredHint = (side: Side, width: number): React.CSSProperties => {
  const left = `clamp(${MARGIN}px, anchor(left), calc(100vw - ${width + MARGIN}px))`;
  const top = `max(${MARGIN}px, anchor(top))`;
  switch (side) {
    case "below":
      return { top: `calc(anchor(bottom) + ${GAP + 4}px)`, left };
    case "above":
      return { bottom: `calc(anchor(top) + ${GAP + 4}px)`, left };
    case "beside":
      return { top, left: `calc(anchor(right) + ${GAP + 4}px)` };
    case "over":
      return { top: `calc(${top} + ${GAP}px)`, left };
  }
};

/** The same position in pixels, for browsers without anchor positioning. */
const measuredHint = (side: Side, width: number, rect: DOMRect) => {
  const left = Math.max(
    MARGIN,
    Math.min(rect.left, window.innerWidth - width - MARGIN)
  );
  const top = Math.max(MARGIN, rect.top);
  switch (side) {
    case "below":
      return { top: rect.bottom + GAP + 4, left };
    case "above":
      return { bottom: window.innerHeight - rect.top + GAP + 4, left };
    case "beside":
      return { top, left: rect.right + GAP + 4 };
    case "over":
      return { top: top + GAP, left };
  }
};

const px = (value?: number) => (value === undefined ? "" : `${value}px`);

/**
 * The pointer used by "Show me" and by the tour: a ring around a control
 * and a line about it. The ring only draws (clicks pass through to the
 * page) and stays on the control as the page scrolls. A "Show me" pointer
 * closes on the next click or Escape; a tour step has Back / Next / Skip,
 * and Escape skips the rest.
 */
export const CoachMark = () => {
  const coach = useGettingStartedStore((store) => store.coach);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!coach) return;

    const anchored = canAnchor();
    let frame = 0;
    let target: HTMLElement | undefined;
    let last = "";
    // An anchor has to come before what it positions in the page, and the
    // phone's menu is added to the page after this is.
    let raised = false;
    const started = performance.now();

    const follow = () => {
      if (!target?.isConnected || target.getClientRects().length === 0) {
        target = firstVisible(coach.target);
        target?.scrollIntoView({ block: "center", inline: "nearest" });
        raised = false;
      }
      if (target) {
        const rect = target.getBoundingClientRect();
        const width = Math.min(
          coach.tour ? TOUR_WIDTH : BUBBLE_WIDTH,
          window.innerWidth - MARGIN * 2
        );
        const side = sideFor(rect, width, !!coach.tour);
        const radius = parseFloat(getComputedStyle(target).borderRadius) || 6;
        const key = `${side} ${width} ${radius}`;
        if (key !== last) {
          last = key;
          setPlaced({ coach, side, width, radius });
        }
        if (root.current && !raised) {
          document.body.appendChild(root.current);
          raised = true;
        }
        if (!anchored && ring.current && hint.current) {
          Object.assign(ring.current.style, {
            top: px(rect.top - 4),
            left: px(rect.left - 4),
            width: px(rect.width + 8),
            height: px(rect.height + 8),
          });
          const at: { top?: number; bottom?: number; left: number } =
            measuredHint(side, width, rect);
          Object.assign(hint.current.style, {
            top: px(at.top),
            bottom: px(at.bottom),
            left: px(at.left),
          });
        }
      } else if (coach.tour) {
        // Not on this screen (say, the sidebar is closed): on to the next.
        if (performance.now() - started > TOUR_WAIT_MS) {
          stepTour(1);
          return;
        }
      } else if (performance.now() - started > WAIT_MS) {
        toast(coach.fallback);
        dismissCoach();
        return;
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);

    const close = coach.tour ? endTour : dismissCoach;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    // A tour step stays while the page is used; its buttons move it on.
    const onPointer = () => {
      if (!coach.tour) dismissCoach();
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [coach]);

  // A placement worked out for an earlier pointer isn't this one's.
  if (!coach || placed?.coach !== coach) return null;

  const anchored = canAnchor();
  const { side, width, radius } = placed;
  const ringStyle: React.CSSProperties = anchored
    ? {
        top: "calc(anchor(top) - 4px)",
        left: "calc(anchor(left) - 4px)",
        width: "calc(anchor-size(width) + 8px)",
        height: "calc(anchor-size(height) + 8px)",
      }
    : {};
  const hintStyle = anchored ? anchoredHint(side, width) : {};
  // Not in React's style types yet.
  const toAnchor = (anchored ? { positionAnchor: ANCHOR } : {}) as React.CSSProperties;

  return createPortal(
    <div
      ref={root}
      aria-live="polite"
    >
      {anchored && (
        <style>{`${coach.target} { anchor-name: ${ANCHOR}; }`}</style>
      )}
      <div
        ref={ring}
        className="pointer-events-none fixed z-[100] border-2 border-brand shadow-[0_0_0_4px_hsl(var(--brand)/0.22)] duration-300 animate-in fade-in zoom-in-95 motion-reduce:animate-none"
        style={{ ...toAnchor, ...ringStyle, borderRadius: radius + 4 }}
      />
      {coach.tour ? (
        <div
          role="dialog"
          aria-label={coach.title}
          // Marks clicks here as part of the tour (see the phone's menu).
          data-gs-tour
          ref={hint}
          className="fixed z-[100] rounded-xl bg-popover p-4 text-popover-foreground shadow-popover duration-300 animate-in fade-in motion-reduce:animate-none"
          style={{ ...toAnchor, ...hintStyle, width }}
        >
          <p className="text-sm font-semibold">{coach.title}</p>
          <p className="mt-1 text-sm leading-snug text-muted-foreground">
            {coach.hint}
          </p>
          <div className="mt-3.5 flex items-center gap-x-1.5">
            <span className="text-xs tabular-nums text-muted-foreground">
              {coach.tour.index + 1} of {coach.tour.total}
            </span>
            <button
              onClick={endTour}
              className="ml-auto h-7 rounded-md px-2 text-xs text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07]"
            >
              Skip
            </button>
            {coach.tour.index > 0 && (
              <button
                onClick={() => stepTour(-1)}
                className="h-7 rounded-md border px-2.5 text-xs font-medium outline-none transition-colors hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05]"
              >
                Back
              </button>
            )}
            <button
              onClick={() => stepTour(1)}
              className="h-7 rounded-md bg-brand px-3 text-xs font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              {coach.tour.index + 1 === coach.tour.total ? "Done" : "Next"}
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={hint}
          role="status"
          className="pointer-events-none fixed z-[100] rounded-lg bg-foreground px-3 py-2 text-sm leading-snug text-background shadow-popover duration-300 animate-in fade-in motion-reduce:animate-none"
          style={{ ...toAnchor, ...hintStyle, width }}
        >
          {coach.hint}
          <span className="mt-1 block text-xs opacity-60">
            Click anywhere or press Esc to close this.
          </span>
        </div>
      )}
    </div>,
    document.body
  );
};
