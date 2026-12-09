"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";
import { useSendChatMessage } from "@/hooks/use-ai-chat";
import { reportGettingStarted } from "@/hooks/use-getting-started";
import { chatIdIn } from "@/hooks/use-active-chat-id";
import { newId } from "@/hooks/use-mutations";
import { cn } from "@/lib/utils";
import type { MessageSkill } from "@/lib/skills";
import type { ChatSource } from "@/models/types";
import { PageTopbar } from "../../_components/page-topbar";
import { Conversation } from "../../ai/_components/conversation";
import { DashboardRecents } from "./dashboard-recents";
import { HomeHero } from "./home-hero";
import { HomeRecentChats } from "./home-recent-chats";

/** How long Home takes to fade out behind a chat that has just started. */
const LEAVE_MS = 220;

/**
 * Home: the AI chat box first, then ways back into your work. Sending a
 * message turns the page into that chat where it stands. The chat takes
 * its own address without a navigation, so there is no loading screen, and
 * Back returns to Home.
 */
export const HomeScreen = ({ firstName }: { firstName?: string }) => {
  const send = useSendChatMessage();
  const pathname = usePathname();

  // The chat showing in place of Home. Set at once when a message is sent;
  // after that it follows the address, which is how Back, Forward and the
  // "Home" and "New chat" links move between Home and the chat.
  const [chatId, setChatId] = useState(() => chatIdIn(pathname));
  const [seenPathname, setSeenPathname] = useState(pathname);
  if (pathname !== seenPathname) {
    setSeenPathname(pathname);
    setChatId(chatIdIn(pathname));
  }

  // Where the message box was on Home, for the chat's box to slide from.
  // Only set while Home is still fading out behind a chat just started.
  const [leftFrom, setLeftFrom] = useState<DOMRect | null>(null);
  const leaving = !!chatId && !!leftFrom;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeftFrom(null), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  // The chat's id is made here, so it can show while the server is still
  // creating it; the answer streams in through the shared store.
  const startChat = (
    content: string,
    attachments: ChatSource[],
    composerBox: DOMRect | null,
    skill?: MessageSkill
  ) => {
    const id = newId();
    void send(id, { content, attachments, skill });
    reportGettingStarted("ask-home");
    setLeftFrom(composerBox);
    setChatId(id);
    window.history.pushState(null, "", `/ai/${id}`);
  };

  return (
    <div className="relative h-full w-full">
      {chatId && (
        <Conversation
          key={chatId}
          chatId={chatId}
          composerFrom={leftFrom}
        />
      )}
      {(!chatId || leaving) && (
        <div
          // Fading out over the chat: seen for a moment, but out of reach.
          inert={leaving}
          className={cn(
            "h-full w-full overflow-y-auto",
            leaving &&
              "pointer-events-none absolute inset-0 overflow-hidden duration-200 animate-out fade-out fill-mode-forwards motion-reduce:hidden"
          )}
        >
          <PageTopbar
            icon={<Home />}
            title="Home"
          />
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 pb-20 sm:px-6">
            <HomeHero
              firstName={firstName}
              onStart={startChat}
              // The chat's own box is the one seen moving.
              composerHidden={leaving}
            />
            <DashboardRecents />
            <HomeRecentChats />
          </div>
        </div>
      )}
    </div>
  );
};
