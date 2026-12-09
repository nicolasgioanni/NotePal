"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AlignLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type Heading = { id: string; text: string; level: 2 | 3 };

/**
 * "On this page": the page's headings, read from the page itself, with the
 * one being read marked. Shown beside the text on wide screens. `className`
 * is for a page whose header is not as tall as the docs' (the guides).
 */
export function TableOfContents({ className }: { className?: string }) {
  const pathname = usePathname();
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    const found = [
      ...document.querySelectorAll<HTMLElement>(
        ".docs-content h2[id], .docs-content h3[id]"
      ),
    ];
    // The heading being read: the last one above a line near the top.
    const onScroll = () => {
      let current = found[0]?.id ?? "";
      for (const heading of found) {
        if (heading.getBoundingClientRect().top <= 140) current = heading.id;
      }
      setActive(current);
    };
    // Once the page has been laid out.
    const frame = requestAnimationFrame(() => {
      setHeadings(
        found.map((heading) => ({
          id: heading.id,
          text: heading.textContent ?? "",
          level: heading.tagName === "H2" ? 2 : 3,
        }))
      );
      onScroll();
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  if (headings.length < 2) return null;

  return (
    <nav
      aria-label="On this page"
      className={cn(
        "docs-toc sticky top-[6.5rem] hidden max-h-[calc(100vh-6.5rem)] w-56 shrink-0 overflow-y-auto py-10 pr-6 xl:block",
        className
      )}
    >
      <p className="flex items-center gap-2 pb-2 text-sm font-medium text-foreground">
        <AlignLeft className="h-3.5 w-3.5" />
        On this page
      </p>
      <ul className="border-l">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              className={cn(
                "-ml-px block border-l py-1.5 text-sm leading-snug outline-none transition-colors hover:text-foreground focus-visible:text-foreground",
                heading.level === 2 ? "pl-4" : "pl-7",
                heading.id === active
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent text-muted-foreground"
              )}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
