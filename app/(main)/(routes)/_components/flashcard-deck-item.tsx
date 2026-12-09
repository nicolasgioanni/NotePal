"use client";

import {
  MoreHorizontal,
  Pencil,
  Trash,
  Zap,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NavRowIcon } from "./nav-row-icon";
import { NavRowLabel, useInlineRename } from "./nav-row-label";
import { FavoriteMenuItem } from "./favorite-menu-item";
import { useMoveTo } from "./move-to";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteItem, useRenameItem } from "@/hooks/use-mutations";

interface FlashcardDeckItemProps {
  id: string;
  label: string;
  icon?: string | null;
  active?: boolean;
  level?: number;
  onClick?: () => void;
  /** Called on hover/focus so the list can prefetch the target page. */
  onPrefetch?: () => void;
}

export const FlashcardDeckItem = ({
  id,
  label,
  icon,
  active,
  level,
  onClick,
  onPrefetch,
}: FlashcardDeckItemProps) => {
  const Icon = Zap;

  const deleteItem = useDeleteItem("flashcardDecks");
  const rename = useInlineRename();
  const renameItem = useRenameItem("flashcardDecks");
  const moveTo = useMoveTo("flashcardDecks", id);

  const handleDelete = () => {
    deleteItem.mutate(id);
  };

  return (
    <>
      <div
        onClick={onClick}
        onMouseEnter={onPrefetch}
        onFocus={onPrefetch}
        role="button"
        data-active={!!active}
        style={{ paddingLeft: `${8 + (level ?? 0) * 14}px` }}
        className="nav-row group"
      >
        <NavRowIcon
          entity="flashcardDecks"
          id={id}
          icon={icon}
          fallback={Icon}
        />
        <NavRowLabel
          label={label}
          renaming={rename.renaming}
          inputRef={rename.inputRef}
          onRename={(title) => renameItem.mutate({ id, title })}
          onDone={rename.stop}
        />
        <div
          onClick={(e) => e.stopPropagation()}
          // Hidden while renaming so the input gets the whole row.
          className={cn(
            "ml-auto flex items-center",
            rename.renaming && "hidden"
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="nav-row-action"
                aria-label="More actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side="right"
              onCloseAutoFocus={rename.onMenuClosed}
              className="w-52"
            >
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={rename.start}
                >
                  <Pencil className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Rename</span>
                </DropdownMenuItem>
                <FavoriteMenuItem
                  entity="flashcardDecks"
                  id={id}
                />
                {moveTo.menuItem}
                <DropdownMenuItem
                  className="cursor-pointer focus:text-destructive"
                  onClick={handleDelete}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  <span>Move to trash</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {moveTo.dialog}
    </>
  );
};

FlashcardDeckItem.Skeleton = function FlashcardDeckItemSkeleton({
  level,
}: {
  level?: number;
}) {
  return (
    <div
      className="flex h-[30px] items-center px-2"
      style={{ paddingLeft: `${8 + (level ?? 0) * 14}px` }}
    >
      <Skeleton className="h-3.5 w-full rounded" />
    </div>
  );
};
