"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Stagger, in milliseconds. */
  delay?: number;
}

/**
 * Fades its children up the first time they scroll into view. The hidden
 * state lives in landing.css behind `prefers-reduced-motion: no-preference`,
 * so with reduced motion (or no JavaScript) the content is just there.
 */
export function Reveal({
  delay = 0,
  className,
  style,
  children,
  ...props
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-shown={shown}
      className={cn("lp-reveal", className)}
      style={
        delay
          ? ({ ...style, "--lp-delay": `${delay}ms` } as React.CSSProperties)
          : style
      }
      {...props}
    >
      {children}
    </div>
  );
}
