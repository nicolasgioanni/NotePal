"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useSettings } from "@/hooks/use-settings";
import { STARTED_KEY } from "@/lib/sign-out";

// A note, flashcard deck or quiz page (not "create", practice or results).
const REMEMBERED = /^\/(documents|flashcards|quiz)\/(?!create$)[^/]+$/;

/**
 * The "Open on start" setting. Remembers the last page visited on this
 * device and, when the app is opened on Home in a new tab or after signing
 * in, goes back to it if the user asked for that.
 */
export function StartPage() {
  const userId = useCurrentUser()?.id;
  const pathname = usePathname();
  const router = useRouter();
  const { settings, isLoaded } = useSettings();
  const lastPageKey = `notepal:last-page:${userId}`;

  useEffect(() => {
    if (userId && REMEMBERED.test(pathname)) {
      localStorage.setItem(lastPageKey, pathname);
    }
  }, [userId, pathname, lastPageKey]);

  useEffect(() => {
    // Once per tab, as soon as the setting is known.
    if (!userId || !isLoaded || sessionStorage.getItem(STARTED_KEY)) return;
    sessionStorage.setItem(STARTED_KEY, "1");

    const lastPage = localStorage.getItem(lastPageKey);
    if (
      settings.startPage === "last" &&
      lastPage &&
      window.location.pathname === "/dashboard" &&
      // A link straight to a settings section should open it where it points.
      !window.location.search
    ) {
      router.replace(lastPage);
    }
  }, [userId, isLoaded, settings.startPage, lastPageKey, router]);

  return null;
}
