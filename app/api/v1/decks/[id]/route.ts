import { apiRoute, notFound } from "@/lib/api/http";
import { deckUpdate } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import { getDeck, trashItemFor, updateDeck } from "@/lib/workspace";

export const GET = apiRoute({}, async ({ userId, params }) => {
  const deck = await getDeck(userId, params.id);
  if (!deck) throw notFound("flashcard deck");
  return serialize.deck(deck);
});

export const PATCH = apiRoute(
  { body: deckUpdate },
  async ({ userId, params, body }) => {
    const updated = await updateDeck(userId, params.id, {
      title: body.title,
      cards: body.cards,
      parentFolderId: body.folder_id,
      favorite: body.favorite,
      icon: body.icon,
    });
    if (!updated) throw notFound("flashcard deck");
    return serialize.deck((await getDeck(userId, params.id))!);
  }
);

/** Moves the deck to the trash. It can be restored in the app for 30 days. */
export const DELETE = apiRoute({}, async ({ userId, params }) => {
  if (!(await getDeck(userId, params.id))) throw notFound("flashcard deck");
  await trashItemFor(userId, "flashcardDecks", params.id);
  return { id: params.id, deleted: true };
});
