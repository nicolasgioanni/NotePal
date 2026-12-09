"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MoreHorizontal, Pencil, Trash } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveChatId } from "@/hooks/use-active-chat-id";
import { stopChat, useIsChatAnswering } from "@/hooks/use-ai-chat";
import { useAllChats } from "@/hooks/use-live-data";
import { useDeleteItem, useRenameItem } from "@/hooks/use-mutations";
import { useScrollFade } from "@/hooks/use-scroll-fade";
import { cn, isTitlePending, toMillis } from "@/lib/utils";
import type { Chat } from "@/models/types";
import { DeleteAlertDialog } from "../delete-alert-dialog";
import { NavRowLabel, useInlineRename } from "../nav-row-label";
import { NewChatRow } from "./sidebar-actions";
import { SidebarSection } from "./sidebar-section";

const DAY = 24 * 60 * 60 * 1000;

/** Chats newest first, split into the history's sections. */
const groupByRecency = (chats: Chat[]) => {
  const today = new Date().setHours(0, 0, 0, 0);
  const groups = [
    { label: "Today", since: today, chats: [] as Chat[] },
    { label: "Previous 7 days", since: today - 7 * DAY, chats: [] as Chat[] },
    { label: "Older", since: -Infinity, chats: [] as Chat[] },
  ];
  [...chats]
    .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt))
    .forEach((chat) =>
      groups
        .find((group) => toMillis(chat.updatedAt) >= group.since)!
        .chats.push(chat)
    );
  return groups.filter((group) => group.chats.length > 0);
};

/** The Chat tab: "New chat", then every saved chat by how recent it is. */
export const ChatList = () => {
  const { chats, isLoading } = useAllChats();
  const chatId = useActiveChatId();
  const router = useRouter();
  const { ref: fadeRef } = useScrollFade();

  return (
    <>
      <div className="mt-2 px-2">
        <NewChatRow />
      </div>
      <div
        ref={fadeRef}
        className="flex min-h-0 flex-1 flex-col gap-y-4 overflow-y-auto px-2 py-4"
      >
        {isLoading ? (
          <div className="flex flex-col gap-y-[3px]">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex h-[30px] items-center px-2"
              >
                <Skeleton className="h-3.5 w-full rounded" />
              </div>
            ))}
          </div>
        ) : chats.length === 0 ? (
          <p className="px-2 py-1 text-sm font-medium text-muted-foreground/60">
            No chats yet
          </p>
        ) : (
          groupByRecency(chats).map((group) => (
            <SidebarSection
              key={group.label}
              id={`chats:${group.label}`}
              label={group.label}
            >
              {group.chats.map((chat) => (
                <ChatItem
                  key={chat.id}
                  id={chat.id!}
                  label={chat.title}
                  titlePending={isTitlePending(chat)}
                  active={chat.id === chatId}
                  onClick={() => router.push(`/ai/${chat.id}`)}
                  onPrefetch={() => router.prefetch(`/ai/${chat.id}`)}
                />
              ))}
            </SidebarSection>
          ))
        )}
      </div>
    </>
  );
};

interface ChatItemProps {
  id: string;
  label: string;
  /** The AI title hasn't arrived yet: show a placeholder for the name. */
  titlePending: boolean;
  active: boolean;
  onClick: () => void;
  onPrefetch: () => void;
}

/** A chat in the history, with the same "..." menu as the page rows. */
const ChatItem = ({
  id,
  label,
  titlePending,
  active,
  onClick,
  onPrefetch,
}: ChatItemProps) => {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const router = useRouter();
  const deleteChat = useDeleteItem("chats");
  const renameChat = useRenameItem("chats");
  const rename = useInlineRename();
  const answering = useIsChatAnswering(id);

  const handleDelete = () => {
    // An answer still being written has nowhere to go.
    stopChat(id);
    deleteChat.mutate(id);
    if (active) router.push("/dashboard");
  };

  return (
    <>
      <div
        onClick={onClick}
        onMouseEnter={onPrefetch}
        onFocus={onPrefetch}
        role="button"
        data-active={active}
        className="nav-row group"
      >
        {titlePending && !rename.renaming ? (
          <Skeleton
            aria-label="Naming this chat"
            className="h-3.5 w-28 max-w-full rounded"
          />
        ) : (
          <NavRowLabel
            label={label}
            renaming={rename.renaming}
            inputRef={rename.inputRef}
            onRename={(title) => renameChat.mutate({ id, title })}
            onDone={rename.stop}
          />
        )}
        {/* While an answer is being written. Hovering swaps it for the menu,
            which takes the same spot. */}
        {answering && !rename.renaming && (
          <Loader2
            aria-label="Answering"
            className="ml-auto !h-3.5 !w-3.5 animate-spin text-muted-foreground group-hover:hidden group-has-[[data-state=open]]:hidden"
          />
        )}
        <div
          onClick={(e) => e.stopPropagation()}
          // Hidden while renaming so the input gets the whole row.
          className={cn(
            "ml-auto flex items-center",
            rename.renaming && "hidden",
            answering &&
              "hidden group-hover:flex group-has-[[data-state=open]]:flex"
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
              className="w-48"
            >
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={rename.start}
                >
                  <Pencil className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Rename</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer focus:text-destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <DeleteAlertDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
};
