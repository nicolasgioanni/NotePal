"use client";
import { Home, MessageCirclePlus, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { focusHomeComposer } from "@/hooks/use-composer-focus";
import { AddButton } from "../add-button";
import { SearchButton } from "../search-button";

/**
 * "New chat" row; also the first row of the Chat tab. A new chat starts in
 * the message box on Home, so this goes there and puts the caret in it.
 */
export const NewChatRow = () => {
  return (
    <Link
      href="/dashboard"
      onClick={focusHomeComposer}
      className="nav-row"
    >
      <MessageCirclePlus />
      <span className="truncate">New chat</span>
    </Link>
  );
};

export const SidebarActions = () => {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-y-[3px]">
      <SearchButton />
      <Link
        href="/dashboard"
        onClick={focusHomeComposer}
        className="nav-row"
        data-active={pathname === "/dashboard"}
      >
        <Home />
        <span className="truncate">Home</span>
      </Link>
      {/* Opens the menu of things to make: notes, folders, decks, quizzes. */}
      <AddButton
        button={
          <button
            className="nav-row data-[state=open]:bg-foreground/[0.055]"
            data-gs="new-page"
          >
            <Plus />
            <span className="truncate">New</span>
          </button>
        }
      />
      <NewChatRow />
    </div>
  );
};
