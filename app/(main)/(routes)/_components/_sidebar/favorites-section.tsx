"use client";

import { useParams, useRouter } from "next/navigation";
import { useFavorites } from "@/hooks/use-item-state";
import { itemHref, type FavoritableEntity } from "@/lib/item-state";
import { DocumentItem } from "../document-item";
import { FlashcardDeckItem } from "../flashcard-deck-item";
import { QuizItem } from "../quiz-item";
import { SidebarSection } from "./sidebar-section";

// The same rows as the page tree, so favorites get the same icon (and icon
// picker), inline rename and "..." menu: rename, remove from favorites, move
// to a folder, move to trash. They aren't wrapped in the tree's SortableRow,
// so they can't be dragged or dropped on.
const rows = {
  documents: { Row: DocumentItem, param: "documentId" },
  flashcardDecks: { Row: FlashcardDeckItem, param: "flashcardDeckId" },
  quizzes: { Row: QuizItem, param: "quizId" },
} satisfies Record<FavoritableEntity, unknown>;

/** Favorited items above the page tree; hidden when there are none. */
export function FavoritesSection() {
  const params = useParams();
  const router = useRouter();
  const { favorites } = useFavorites();

  if (favorites.length === 0) return null;

  return (
    <SidebarSection
      id="favorites"
      label="Favorites"
      className="mb-3"
    >
      {favorites.map(({ entity, id, title, icon }) => {
        const { Row, param } = rows[entity];
        const href = itemHref(entity, id);
        return (
          <Row
            key={`${entity}-${id}`}
            id={id}
            label={title}
            icon={icon}
            active={params[param] === id}
            onClick={() => router.push(href)}
            onPrefetch={() => router.prefetch(href, { kind: "full" })}
          />
        );
      })}
    </SidebarSection>
  );
}
