"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys, type ListEntity } from "@/lib/query-keys";
import { Folder } from "@/models/types";
import { useCurrentUser } from "./use-current-user";

// What happens to the page on screen when the item it shows goes away.

/** Ids of open items this tab deleted itself and has already left. */
const leftAfterDelete = new Set<string>();

/**
 * The note, deck or quiz the current URL shows, if any. Quiz practice and
 * results pages count as their quiz.
 */
export const useOpenItem = () => {
  const params = useParams();
  const open = (
    [
      ["documents", params.documentId],
      ["flashcardDecks", params.flashcardDeckId],
      ["quizzes", params.quizId],
    ] as const
  ).find(([, id]) => typeof id === "string");
  return open ? { entity: open[0], id: open[1] as string } : undefined;
};

/**
 * Returns a function for delete flows: call it with what is about to be
 * deleted, and if the open page is that item, or lives anywhere inside that
 * folder, it goes back to the dashboard. Call it before removing the item
 * from the cache.
 */
export const useLeaveIfDeleting = () => {
  const open = useOpenItem();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  /** Whether the open item sits in this folder, at any depth. */
  const isInside = (folderId: string) => {
    if (!open) return false;
    // The sidebar keeps a list of every folder's subfolders.
    const parentOf = new Map(
      queryClient
        .getQueriesData<Folder[]>({
          queryKey: [...queryKeys.folders.root(userId), "list"],
        })
        .flatMap(([, folders]) => folders ?? [])
        .map((folder) => [folder.id, folder.parentFolderId])
    );
    let parent = queryClient.getQueryData<{ parentFolderId?: string | null }>(
      queryKeys[open.entity].detail(userId, open.id)
    )?.parentFolderId;
    for (let depth = 0; parent && depth < 100; depth++) {
      if (parent === folderId) return true;
      parent = parentOf.get(parent);
    }
    return false;
  };

  return (entity: ListEntity, id: string) => {
    if (!open) return;
    const deleting =
      entity === "folders"
        ? isInside(id)
        : entity === open.entity && id === open.id;
    if (!deleting) return;
    leftAfterDelete.add(open.id);
    router.replace("/dashboard");
  };
};

/**
 * For item pages. Tells apart an item that was on screen and then
 * disappeared (deleted here, in another tab, or along with its folder) from
 * one that was never there (a mistyped or someone else's URL).
 *
 * - "deleted": the page is already redirecting to the dashboard; render
 *   nothing.
 * - "missing": show the not-found page.
 */
export const useItemPresence = (
  id: string,
  found: boolean,
  isLoading: boolean
) => {
  const router = useRouter();
  const [seenId, setSeenId] = useState<string>();
  if (found && seenId !== id) setSeenId(id);

  const gone = !found && !isLoading;
  const deleted = gone && seenId === id;

  useEffect(() => {
    if (!deleted) return;
    // No toast when this tab did the deleting: it already says so.
    if (!leftAfterDelete.has(id)) {
      toast("This page was deleted.", { id: `deleted-${id}` });
    }
    router.replace("/dashboard");
  }, [deleted, id, router]);

  if (deleted) return "deleted";
  return gone ? "missing" : "present";
};
