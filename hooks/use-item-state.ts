"use client";

import { useEffect } from "react";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { markOpened, setFavorite } from "@/db/firebase/item-state";
import type { FavoritableEntity } from "@/lib/item-state";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUser } from "./use-current-user";
import {
  useAllDocuments,
  useAllFlashcardDecks,
  useAllQuizzes,
} from "./use-live-data";
import { patchItem, rollback } from "./use-mutations";

// Favorites and "recently opened" (see lib/item-state.ts for the data model).

type ItemState = {
  id?: string;
  icon?: string | null;
  deletedAt?: unknown;
  favoritedAt?: number | null;
  lastOpenedAt?: number;
};

export interface WorkspaceItem {
  entity: FavoritableEntity;
  id: string;
  title: string;
  /** The item's own emoji, if it has one (see components/item-icon.tsx). */
  icon: string | null;
  favoritedAt: number | null;
  lastOpenedAt: number | null;
}

/**
 * Whether an item is a favorite, and a toggle that updates the star, the row
 * menus and the sidebar's Favorites section at once.
 */
export const useFavorite = (entity: FavoritableEntity, id?: string) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  // Every list writes its items to their detail queries, so this is already
  // cached for anything on screen. skipToken: read it, never fetch.
  const item = useQuery<ItemState | null>({
    queryKey: queryKeys[entity].detail(userId, id),
    queryFn: skipToken,
  }).data;
  const favorited = !!item?.favoritedAt;

  const mutation = useMutation({
    mutationFn: (next: boolean) => setFavorite(entity, id!, next),
    onMutate: (next) =>
      patchItem<ItemState>(queryClient, entity, userId, id!, (current) => ({
        ...current,
        favoritedAt: next ? Date.now() : null,
      })),
    onError: rollback(queryClient, "Couldn't update your favorites."),
  });

  return {
    favorited,
    toggle: () => {
      if (id) mutation.mutate(!favorited);
    },
  };
};

/** How long an item must stay open before it counts as visited. */
const OPENED_AFTER_MS = 1000;

/**
 * Records one "opened" per visit to an item's page, once it has loaded and
 * stayed open for a moment (so clicking through pages doesn't write each
 * one). Edits and re-renders while the page is open don't write again.
 */
export const useTrackOpened = (
  entity: FavoritableEntity,
  id: string | undefined,
  loaded: boolean
) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;

  useEffect(() => {
    if (!id || !loaded || !userId) return;

    const timer = setTimeout(() => {
      const now = Date.now();
      patchItem<ItemState>(queryClient, entity, userId, id, (item) => ({
        ...item,
        lastOpenedAt: now,
      }));
      // Not worth interrupting the user over: the item just keeps its place.
      markOpened(entity, id).catch((error) =>
        console.error("Couldn't record the visit:", error)
      );
    }, OPENED_AFTER_MS);
    return () => clearTimeout(timer);
  }, [entity, id, loaded, userId, queryClient]);
};

/**
 * Every note, deck and quiz that isn't in the trash, with its favorite and
 * last-opened times.
 */
const useWorkspaceItems = () => {
  const { documents, isLoading: documentsLoading } = useAllDocuments();
  const { flashcardDecks, isLoading: decksLoading } = useAllFlashcardDecks();
  const { quizzes, isLoading: quizzesLoading } = useAllQuizzes();

  const from = (
    entity: FavoritableEntity,
    list: (ItemState & { title: string })[]
  ): WorkspaceItem[] =>
    list
      // The "all" lists already leave out the trash; this keeps it that way
      // if an item is patched in the cache while it's being trashed.
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        entity,
        id: item.id!,
        title: item.title,
        icon: item.icon || null,
        favoritedAt: item.favoritedAt || null,
        lastOpenedAt: item.lastOpenedAt || null,
      }));

  return {
    items: [
      ...from("documents", documents),
      ...from("flashcardDecks", flashcardDecks),
      ...from("quizzes", quizzes),
    ],
    isLoading: documentsLoading || decksLoading || quizzesLoading,
  };
};

/** Favorited items, in the order they were added. */
export const useFavorites = () => {
  const { items, isLoading } = useWorkspaceItems();
  return {
    favorites: items
      .filter((item) => item.favoritedAt)
      .sort((a, b) => a.favoritedAt! - b.favoritedAt!),
    isLoading,
  };
};

/** The most recently opened items, newest first. */
export const useRecents = (limit: number) => {
  const { items, isLoading } = useWorkspaceItems();
  return {
    recents: items
      .filter((item) => item.lastOpenedAt)
      .sort((a, b) => b.lastOpenedAt! - a.lastOpenedAt!)
      .slice(0, limit),
    isLoading,
  };
};
