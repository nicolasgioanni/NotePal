"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { ItemIcon } from "@/components/item-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { TimeAgo } from "@/components/time-ago";
import { useRecents, type WorkspaceItem } from "@/hooks/use-item-state";
import { useScrollFade } from "@/hooks/use-scroll-fade";
import { itemHref, itemKinds } from "@/lib/item-state";
import { cn } from "@/lib/utils";

const MAX_RECENTS = 8;

/** A compact card: the icon in a tinted tile, then the title and when. */
const RecentCard = ({ item }: { item: WorkspaceItem }) => (
  <Link
    href={itemHref(item.entity, item.id)}
    title={item.title}
    className="group flex w-36 shrink-0 snap-start flex-col gap-2.5 rounded-xl border bg-card p-3 shadow-card outline-none transition hover:border-foreground/15 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transition-none"
  >
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground/[0.05] transition-colors group-hover:bg-foreground/[0.08] motion-reduce:transition-none">
      <ItemIcon
        icon={item.icon}
        fallback={itemKinds[item.entity].fallback}
        size={item.icon ? 20 : 16}
      />
    </span>
    <span className="line-clamp-2 min-h-10 text-sm font-medium leading-5">
      {item.title}
    </span>
    <span className="text-xs text-muted-foreground">
      <TimeAgo time={item.lastOpenedAt!} />
    </span>
  </Link>
);

/** Mouse-only: the keyboard reaches every card with Tab, which scrolls it in. */
const ScrollButton = ({
  side,
  onClick,
}: {
  side: "left" | "right";
  onClick: () => void;
}) => (
  <button
    type="button"
    tabIndex={-1}
    aria-hidden
    onClick={onClick}
    className={cn(
      "absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-muted-foreground opacity-0 shadow-md transition hover:text-foreground group-hover/recents:opacity-100 motion-reduce:transition-none [@media(hover:none)]:hidden",
      side === "left" ? "left-0 -translate-x-1/2" : "right-0 translate-x-1/2"
    )}
  >
    {side === "left" ? (
      <ChevronLeft className="h-4 w-4" />
    ) : (
      <ChevronRight className="h-4 w-4" />
    )}
  </button>
);

/**
 * "Recently visited": the last few notes, decks and quizzes the user opened,
 * newest first. Self-contained: it reads its own data (useRecents) and takes
 * no props, so it can be placed in any column.
 */
export const DashboardRecents = () => {
  const { recents, isLoading } = useRecents(MAX_RECENTS);

  // The sides with cards scrolled out of view get a fade and an arrow button.
  const scroller = useRef<HTMLDivElement>(null);
  const { ref: fadeRef, hidden } = useScrollFade({
    axis: "x",
    size: "var(--fade)",
  });
  const setScroller = useCallback(
    (el: HTMLDivElement | null) => {
      scroller.current = el;
      return fadeRef(el);
    },
    [fadeRef]
  );

  const scrollBy = (direction: 1 | -1) => {
    const el = scroller.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.8 });
  };

  // Nothing opened yet (a brand new account): no empty section.
  if (!isLoading && recents.length === 0) return null;

  return (
    <section>
      <h2 className="section-label mb-3 flex items-center gap-x-1.5 px-0.5">
        <Clock className="h-3.5 w-3.5" />
        Recently visited
      </h2>
      <div className="group/recents relative">
        {/* The row runs through the page's side padding, where cards fade
            out, so a card is never cut by a hard edge; snapping still lines
            cards up with the column. The vertical padding is room for the
            cards' shadow and focus ring. */}
        <div
          ref={setScroller}
          // Tabbing to a card that is partly in the fade brings all of it
          // into the column; the browser's own focus scroll can stop short.
          onFocus={(event) =>
            event.target.scrollIntoView({ block: "nearest", inline: "nearest" })
          }
          className="scrollbar-none -mx-4 -my-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 py-3 [--fade:1rem] motion-reduce:scroll-auto sm:-mx-6 sm:scroll-px-6 sm:px-6 sm:[--fade:1.5rem]"
        >
          {isLoading
            ? // Card-sized stand-ins, so what's below doesn't jump down later.
              [0, 1, 2, 3].map((card) => (
                <Skeleton
                  key={card}
                  className="h-[134px] w-36 shrink-0 rounded-xl"
                />
              ))
            : recents.map((item) => (
                <RecentCard
                  key={`${item.entity}-${item.id}`}
                  item={item}
                />
              ))}
        </div>
        {hidden.start && (
          <ScrollButton
            side="left"
            onClick={() => scrollBy(-1)}
          />
        )}
        {hidden.end && (
          <ScrollButton
            side="right"
            onClick={() => scrollBy(1)}
          />
        )}
      </div>
    </section>
  );
};
