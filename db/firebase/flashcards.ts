"use server";

import { requireUserId } from "@/lib/auth";
import { adminDb, userRef } from "@/lib/firebase-admin";
import { createDeck } from "@/lib/workspace";
import {
  FlashcardDeck,
  FlashcardDeckCreateData,
  FlashcardDeckUpdateData,
  Flashcard,
  FlashcardUpdateData,
  FlashcardCreateData,
} from "@/models/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const decks = (userId: string) => userRef(userId).collection("flashcard-decks");

export const createFlashcardDeck = async (data: FlashcardDeckCreateData) => {
  return createDeck(await requireUserId(), data);
};

export const getFlashcardDeckById = async (deckId: string) => {
  const userId = await requireUserId();

  const snapshot = await decks(userId).doc(deckId).get();
  if (!snapshot.exists) {
    throw new Error("Flashcard deck not found");
  }
  return JSON.stringify(snapshot.data() as FlashcardDeck);
};

export const updateFlashcardDeck = async (
  deckId: string,
  data: FlashcardDeckUpdateData
) => {
  const userId = await requireUserId();

  const update: FlashcardDeckUpdateData = {};
  if (data.title !== undefined) update.title = data.title;
  if (data.parentFolderId !== undefined)
    update.parentFolderId = data.parentFolderId;

  await decks(userId).doc(deckId).update({ ...update });
};

/** Read-modify-write of a deck's cards inside a transaction. */
const editCards = async (
  deckId: string,
  edit: (cards: Flashcard[]) => Flashcard[]
) => {
  const userId = await requireUserId();
  const ref = decks(userId).doc(deckId);

  await adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) {
      throw new Error("Flashcard deck not found");
    }
    const cards = (snapshot.data()?.flashcards as Flashcard[]) || [];
    tx.update(ref, { flashcards: edit(cards) });
  });
};

export const createFlashcard = async (
  deckId: string,
  data: FlashcardCreateData
) => {
  // The client may pass the id it already shows optimistically.
  const id = data.id && UUID.test(data.id) ? data.id : crypto.randomUUID();
  const card: Flashcard = { id, front: data.front, back: data.back };

  await editCards(deckId, (cards) => [...cards, card]);
};

export const updateFlashcard = async (
  deckId: string,
  flashcardId: string,
  data: FlashcardUpdateData
) => {
  await editCards(deckId, (cards) =>
    cards.map((card) =>
      card.id === flashcardId
        ? {
            ...card,
            ...(data.front !== undefined && { front: data.front }),
            ...(data.back !== undefined && { back: data.back }),
          }
        : card
    )
  );
};

export const deleteFlashcard = async (deckId: string, flashcardId: string) => {
  await editCards(deckId, (cards) =>
    cards.filter((card) => card.id !== flashcardId)
  );
};
