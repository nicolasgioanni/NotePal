"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAllChats } from "@/hooks/use-live-data";
import { isTitlePending, toMillis } from "@/lib/utils";

const MAX_CHATS = 4;

const dayFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

/** "3:42 PM" for today, "Dec 2" for anything older. */
const when = (millis: number) =>
  millis >= new Date().setHours(0, 0, 0, 0)
    ? timeFormat.format(millis)
    : dayFormat.format(millis);

/** "Recent chats": the last few conversations, newest first. */
export const HomeRecentChats = () => {
  const { chats, isLoading } = useAllChats();

  // No chats yet: the box above is the invitation, so no empty section.
  if (!isLoading && chats.length === 0) return null;

  const recent = [...chats]
    .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt))
    .slice(0, MAX_CHATS);

  return (
    <section>
      <h2 className="section-label mb-2 flex items-center gap-x-1.5 px-0.5">
        <MessageCircle className="h-3.5 w-3.5" />
        Recent chats
      </h2>
      <div className="-mx-2 flex flex-col gap-y-px">
        {isLoading &&
          [0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex h-[30px] items-center px-2"
            >
              <Skeleton className="h-3.5 w-full rounded" />
            </div>
          ))}
        {recent.map((chat) => (
          <Link
            key={chat.id}
            href={`/ai/${chat.id}`}
            className="nav-row"
          >
            <MessageCircle />
            {isTitlePending(chat) ? (
              <Skeleton className="h-3.5 w-28 rounded" />
            ) : (
              <span className="truncate text-foreground">{chat.title}</span>
            )}
            <span className="ml-auto shrink-0 pl-3 text-xs font-normal text-muted-foreground">
              {when(toMillis(chat.updatedAt))}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};
