"use client";

import { Star, StarOff } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useFavorite } from "@/hooks/use-item-state";
import type { FavoritableEntity } from "@/lib/item-state";

interface FavoriteMenuItemProps {
  entity: FavoritableEntity;
  id: string;
}

/** "Add to favorites" / "Remove from favorites" for a row's "..." menu. */
export const FavoriteMenuItem = ({ entity, id }: FavoriteMenuItemProps) => {
  const { favorited, toggle } = useFavorite(entity, id);
  const Icon = favorited ? StarOff : Star;

  return (
    <DropdownMenuItem
      className="cursor-pointer"
      onClick={toggle}
    >
      <Icon className="mr-2 h-4 w-4 text-muted-foreground" />
      <span>{favorited ? "Remove from favorites" : "Add to favorites"}</span>
    </DropdownMenuItem>
  );
};
