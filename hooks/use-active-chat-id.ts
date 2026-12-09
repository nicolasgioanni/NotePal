"use client";

import { usePathname } from "next/navigation";

/** The chat id in a pathname like /ai/{chatId}, if it is one. */
export const chatIdIn = (pathname: string) =>
  pathname.match(/^\/ai\/([^/]+)$/)?.[1] ?? null;

/**
 * The chat that is open, read from the address rather than the route's
 * params: a chat started on Home takes its address without a navigation
 * (history.pushState), which usePathname follows and useParams doesn't.
 */
export const useActiveChatId = () => chatIdIn(usePathname());
