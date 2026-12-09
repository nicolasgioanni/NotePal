"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Folder, FolderInput, Home } from "lucide-react";
import { toast } from "sonner";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useAllFolders } from "@/hooks/use-live-data";
import { useMoveItem } from "@/hooks/use-mutations";
import { queryKeys, type TreeEntity } from "@/lib/query-keys";

/**
 * "Move to..." for a sidebar row: the keyboard way to do what dragging does.
 * Put `menuItem` in the row's "..." menu and `dialog` next to the row.
 */
export const useMoveTo = (entity: TreeEntity, id: string) => {
  const [open, setOpen] = useState(false);

  return {
    menuItem: (
      <DropdownMenuItem
        className="cursor-pointer"
        onClick={() => setOpen(true)}
      >
        <FolderInput className="mr-2 h-4 w-4 text-muted-foreground" />
        <span>Move to...</span>
      </DropdownMenuItem>
    ),
    dialog: (
      <Dialog
        open={open}
        onOpenChange={setOpen}
      >
        <DialogContent
          className="top-[20%] translate-y-0 overflow-hidden p-0 sm:max-w-md"
          // The row is a button: keys typed here aren't meant for it.
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <DialogTitle className="sr-only">Move to</DialogTitle>
          <FolderPicker
            entity={entity}
            id={id}
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    ),
  };
};

/** Search, "Top level", and every folder the item could move into. */
function FolderPicker({
  entity,
  id,
  onDone,
}: {
  entity: TreeEntity;
  id: string;
  onDone: () => void;
}) {
  const userId = useCurrentUser()?.id;
  const queryClient = useQueryClient();
  const { folders } = useAllFolders();
  const { moveToEnd } = useMoveItem();
  const [search, setSearch] = useState("");

  const item = queryClient.getQueryData<{
    title: string;
    parentFolderId?: string | null;
  }>(queryKeys[entity].detail(userId, id));
  const current = item?.parentFolderId ?? null;

  const byId = new Map(folders.map((folder) => [folder.id!, folder]));
  /** The folder and the folders it's in, outermost first. */
  const pathTo = (folderId: string) => {
    const path: (typeof folders)[number][] = [];
    for (
      let folder = byId.get(folderId);
      folder && !path.includes(folder);
      folder = byId.get(folder.parentFolderId ?? "")
    ) {
      path.unshift(folder);
    }
    return path;
  };

  const term = search.trim().toLowerCase();
  const options = folders
    .map((folder) => {
      const path = pathTo(folder.id!);
      return {
        folder,
        path,
        location: path
          .slice(0, -1)
          .map((parent) => parent.title)
          .join(" / "),
      };
    })
    // A folder can't go into itself or anything inside it.
    .filter(
      ({ path }) =>
        entity !== "folders" || !path.some((folder) => folder.id === id)
    )
    .filter(({ folder }) => folder.title.toLowerCase().includes(term))
    .sort(
      (a, b) =>
        a.folder.title.localeCompare(b.folder.title) ||
        a.location.localeCompare(b.location)
    );
  const showTopLevel = "top level".includes(term) || "root".includes(term);

  const moveTo = (folderId: string | null, name: string) => {
    moveToEnd(entity, id, folderId);
    toast(`Moved to ${name}`);
    onDone();
  };

  const currentMark = (
    <span className="ml-auto flex shrink-0 items-center gap-x-1 pl-2 text-xs text-muted-foreground">
      <Check className="!h-3.5 !w-3.5" />
      Current
    </span>
  );

  return (
    <Command
      shouldFilter={false}
      className="[&_[cmdk-item]_svg]:h-[18px] [&_[cmdk-item]_svg]:w-[18px]"
    >
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder={
          item ? `Move "${item.title}" to...` : "Move to a folder..."
        }
      />
      <CommandList>
        <CommandEmpty>No folders found</CommandEmpty>
        <CommandGroup>
          {showTopLevel && (
            <CommandItem
              value="top-level"
              disabled={current === null}
              onSelect={() => moveTo(null, "the top level")}
              className="cursor-pointer"
            >
              <Home className="mr-2 shrink-0 text-muted-foreground" />
              <span>Top level</span>
              {current === null && currentMark}
            </CommandItem>
          )}
          {options.map(({ folder, location }) => (
            <CommandItem
              key={folder.id}
              value={folder.id}
              disabled={current === folder.id}
              onSelect={() => moveTo(folder.id!, folder.title)}
              className="cursor-pointer"
            >
              <Folder className="mr-2 shrink-0 text-muted-foreground" />
              <span className="truncate">{folder.title}</span>
              {location && (
                <span className="ml-2 truncate text-xs text-muted-foreground">
                  in {location}
                </span>
              )}
              {current === folder.id && currentMark}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
