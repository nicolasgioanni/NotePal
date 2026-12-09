import { apiRoute, paginate } from "@/lib/api/http";
import { deckCreate, listQuery } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import {
  createDeck,
  folderOrNull,
  getDeck,
  listDecks,
  toCards,
} from "@/lib/workspace";

export const GET = apiRoute({ query: listQuery }, async ({ userId, query }) => {
  const decks = await listDecks(userId);
  return paginate(decks.map(serialize.deckSummary), query);
});

export const POST = apiRoute(
  { body: deckCreate, status: 201 },
  async ({ userId, body }) => {
    const id = await createDeck(userId, {
      title: body.title,
      flashcards: toCards(body.cards),
      parentFolderId: await folderOrNull(userId, body.folder_id),
    });
    return serialize.deck((await getDeck(userId, id))!);
  }
);
