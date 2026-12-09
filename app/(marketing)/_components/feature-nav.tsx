"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface FeatureNavProps {
  items: { id: string; label: string }[];
}

/**
 * The list that stays pinned beside the feature sections on wide screens
 * and marks whichever one is in the middle of the viewport.
 */
export function FeatureNav({ items }: FeatureNavProps) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      // A thin band across the middle of the viewport.
      { rootMargin: "-45% 0px -50% 0px" }
    );
    for (const { id } of items) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav
      aria-label="Features"
      className="hidden lg:block"
    >
      <ul className="sticky top-14 flex flex-col gap-y-1 py-16 pl-10 pr-6">
        {items.map(({ id, label }) => {
          const current = id === active;
          return (
            <li
              key={id}
              className="relative"
            >
              <span
                aria-hidden
                className={cn(
                  "absolute -left-10 top-1 h-5 w-0.5 bg-foreground transition-opacity duration-200",
                  current ? "opacity-100" : "opacity-0"
                )}
              />
              <a
                href={`#${id}`}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "block rounded-sm py-1 text-sm outline-none transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60",
                  current
                    ? "font-medium text-foreground"
                    : "text-muted-foreground/70"
                )}
              >
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
