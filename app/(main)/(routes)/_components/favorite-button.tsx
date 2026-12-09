"use client";

import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavorite } from "@/hooks/use-item-state";
import type { FavoritableEntity } from "@/lib/item-state";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  entity: FavoritableEntity;
  /** Nothing is rendered until the item has loaded. */
  id?: string;
}

/** The star in a page's top bar. */
export const FavoriteButton = ({ entity, id }: FavoriteButtonProps) => {
  const { favorited, toggle } = useFavorite(entity, id);
  if (!id) return null;

  const label = favorited ? "Remove from favorites" : "Add to favorites";

  return (
    <Button
      size="hug"
      variant="ghost"
      onClick={toggle}
      aria-label={label}
      aria-pressed={favorited}
      title={label}
      className="h-7 w-7 shrink-0 text-muted-foreground hover:bg-foreground/[0.07]"
    >
      <Star
        className={cn(
          "h-[18px] w-[18px] transition-colors motion-reduce:transition-none",
          favorited && "fill-amber-400 text-amber-400"
        )}
      />
    </Button>
  );
};
