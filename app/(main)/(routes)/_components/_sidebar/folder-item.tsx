"use client";

import { cn } from "@/lib/utils";
import {
  ChevronRight,
  FilePlus,
  Folder,
  FolderOpen,
  FolderPlus,
  Mic,
  MoreHorizontal,
  Pencil,
  Plus,
  Smile,
  Trash,
  Upload,
  WandSparkles,
  Zap,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NavRowLabel, useInlineRename } from "../nav-row-label";
import { useMoveTo } from "../move-to";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useCreateDocument,
  useCreateFolder,
  useDeleteItem,
  useRenameItem,
  useSetIcon,
} from "@/hooks/use-mutations";
import { IconPicker } from "@/components/icon-picker/icon-picker";
import { ItemIcon } from "@/components/item-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { useImport } from "@/hooks/use-import";
import { useLecture } from "@/hooks/use-lecture";

interface FolderItemProps {
  id: string;
  label: string;
  icon?: string | null;
  expanded: boolean;
  level?: number;
  onClick?: () => void;
}

export const FolderItem = ({
  id,
  label,
  icon,
  expanded,
  level,
  onClick,
}: FolderItemProps) => {
  const createDocument = useCreateDocument();
  const createFolder = useCreateFolder();
  const deleteFolder = useDeleteItem("folders");
  const rename = useInlineRename();
  const renameFolder = useRenameItem("folders");
  const moveTo = useMoveTo("folders", id);
  const router = useRouter();
  const openImport = useImport((store) => store.onOpen);
  const openLecture = useLecture((store) => store.onOpen);
  const setIcon = useSetIcon("folders");
  // The folder's icon turns into the expand chevron on hover, so its picker
  // opens from the "..." menu instead, once that menu has closed.
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const openPickerAfterMenu = useRef(false);

  const FolderIcon = expanded ? FolderOpen : Folder;

  const handleDelete = (id: string) => {
    deleteFolder.mutate(id);
  };

  const handleCreateFolder = () => {
    createFolder(id);
    if (!expanded) {
      onClick?.();
    }
  };

  const handleCreateDocument = () => {
    createDocument(id);
    if (!expanded) {
      onClick?.();
    }
  };

  return (
    <>
      <div
        onClick={onClick}
        role="button"
        style={{ paddingLeft: `${8 + (level ?? 0) * 14}px` }}
        className="nav-row group"
      >
        {/* Folder icon swaps to a chevron on hover, like Notion's page rows. */}
        <IconPicker
          icon={icon}
          open={iconPickerOpen}
          onOpenChange={setIconPickerOpen}
          onChange={(next) => setIcon.mutate({ id, icon: next })}
        >
          <span className="relative flex h-[18px] w-[18px] shrink-0 items-center justify-center">
            <ItemIcon
              icon={icon}
              fallback={FolderIcon}
              className="text-current group-hover:opacity-0"
            />
            <ChevronRight
              className={cn(
                "absolute h-4 w-4 opacity-0 transition-transform group-hover:opacity-100",
                expanded && "rotate-90"
              )}
            />
          </span>
        </IconPicker>
        <NavRowLabel
          label={label}
          renaming={rename.renaming}
          inputRef={rename.inputRef}
          onRename={(title) => renameFolder.mutate({ id, title })}
          onDone={rename.stop}
        />
        <div
          onClick={(e) => e.stopPropagation()}
          // Hidden while renaming so the input gets the whole row.
          className={cn(
            "ml-auto flex items-center gap-x-0.5",
            rename.renaming && "hidden"
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="nav-row-action"
                aria-label="Folder actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side="right"
              className="w-48"
              onCloseAutoFocus={(event) => {
                rename.onMenuClosed(event);
                if (openPickerAfterMenu.current) {
                  openPickerAfterMenu.current = false;
                  setIconPickerOpen(true);
                }
              }}
            >
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={rename.start}
                >
                  <Pencil className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Rename</span>
                </DropdownMenuItem>
                {moveTo.menuItem}
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => (openPickerAfterMenu.current = true)}
                >
                  <Smile className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>{icon ? "Change icon" : "Add icon"}</span>
                </DropdownMenuItem>
                {/* From every note in the folder and its subfolders. */}
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => router.push(`/flashcards/create?folder=${id}`)}
                >
                  <Zap className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Make flashcards</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => router.push(`/quiz/create?folder=${id}`)}
                >
                  <WandSparkles className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Make a quiz</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer focus:text-destructive"
                  onClick={() => handleDelete(id)}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  <span>Move to trash</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="nav-row-action"
                aria-label="Add inside folder"
              >
                <Plus className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              side="right"
              className="w-48"
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={handleCreateDocument}
                >
                  <FilePlus className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Blank document</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={handleCreateFolder}
                >
                  <FolderPlus className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>New folder</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => openImport(id)}
                >
                  <Upload className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Import</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => openLecture(id)}
                >
                  <Mic className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Record lecture</span>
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

FolderItem.Skeleton = function FolderItemSkeleton({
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
