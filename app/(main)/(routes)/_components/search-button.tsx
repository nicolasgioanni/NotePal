"use client";
import { useSearch } from "@/hooks/use-search";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

interface SearchButtonProps {
  variant?: "ghost" | "default" | "secondary" | "outline";
}

export const SearchButton = ({ variant }: SearchButtonProps) => {
  const search = useSearch();
  const isField = variant === "outline";

  return (
    <button
      className={cn(
        "group",
        isField
          ? "flex h-9 w-full items-center gap-2 rounded-lg bg-muted/70 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
          : "nav-row"
      )}
      onClick={search.onOpen}
      data-gs="search"
    >
      <Search className={cn(isField && "h-4 w-4 shrink-0")} />
      <span className="truncate">Search</span>
      <kbd
        className={cn(
          "pointer-events-none ml-auto select-none text-xs font-normal text-muted-foreground/80",
          !isField && "opacity-0 transition group-hover:opacity-100"
        )}
      >
        ⌘K
      </kbd>
    </button>
  );
};
