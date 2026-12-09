import "server-only";

import { adminDb, userRef } from "@/lib/firebase-admin";
import {
  collectionNames,
  publishableEntities,
  type PublishableType,
} from "@/lib/query-keys";
import { isQuestionType } from "@/lib/quiz";
import type { Flashcard, Question } from "@/models/types";

// Notes, flashcard decks and quizzes published to the web. `published/{slug}`
// maps an unguessable slug to the item it shows:
// { userId, type, itemId, publishedAt }. Links made when only notes could be
// published have { userId, documentId, publishedAt } instead and keep working.
// The collection is closed in firestore.rules: server actions write it
// (db/firebase/publish.ts) and the public page reads it, both through the
// Admin SDK.
//
// The public page shows the live item, not a copy taken at publish time, so
// edits appear without republishing and unpublishing is the only switch.

/** Slugs are Firestore auto ids: 20 random letters and digits. */
const SLUG = /^[A-Za-z0-9]{20}$/;

export const publishedRef = (slug: string) =>
  adminDb().collection("published").doc(slug);

export const isPublishableType = (value: unknown): value is PublishableType =>
  typeof value === "string" && Object.hasOwn(publishableEntities, value);

/** The user's collection that holds items of a publishable type. */
export const publishableCollection = (userId: string, type: PublishableType) =>
  userRef(userId).collection(collectionNames[publishableEntities[type]]);

/** Only what the public page shows. Nothing else about the item leaves the server. */
export type Published =
  | { type: "note"; title: string; markdown: string; updatedAt: Date }
  | { type: "deck"; title: string; cards: Flashcard[] }
  | { type: "quiz"; title: string; questions: Question[] };

const text = (value: unknown) => (typeof value === "string" ? value : "");

const texts = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];

const publicCards = (cards: unknown): Flashcard[] =>
  (Array.isArray(cards) ? cards : []).map((card, index) => ({
    id: text(card?.id) || String(index),
    front: text(card?.front),
    back: text(card?.back),
  }));

/**
 * The questions with their answers: the visitor's browser grades them, so the
 * answers are sent along (anyone with the link may see them anyway).
 */
const publicQuestions = (questions: unknown): Question[] =>
  (Array.isArray(questions) ? questions : []).map((question, index) => {
    const answers = texts(question?.answers);
    const accepted = texts(question?.accepted_answers);
    const explanation = text(question?.explanation);
    return {
      id: text(question?.id) || String(index),
      ...(isQuestionType(question?.type) && { type: question.type }),
      question: text(question?.question),
      answer: text(question?.answer),
      false_answers: texts(question?.false_answers),
      ...(answers.length > 0 && { answers }),
      ...(accepted.length > 0 && { accepted_answers: accepted }),
      ...(explanation && { explanation }),
    };
  });

/** The item behind a public link, or null if the link isn't (or is no longer) valid. */
export async function getPublished(slug: string): Promise<Published | null> {
  if (!SLUG.test(slug)) return null;

  const entry = (await publishedRef(slug).get()).data();
  if (!entry) return null;

  // Entries without a type are notes published before decks and quizzes could be.
  const type = entry.type ?? "note";
  const itemId = entry.itemId ?? entry.documentId;
  if (!isPublishableType(type) || typeof itemId !== "string" || !itemId) {
    return null;
  }

  const item = (
    await publishableCollection(entry.userId, type).doc(itemId).get()
  ).data();
  // The item must still point back at this link, and not be in the trash.
  if (!item || item.publishedSlug !== slug || item.deletedAt) return null;

  const title = text(item.title) || "Untitled";
  switch (type) {
    case "note": {
      const updated = item.updatedAt ?? entry.publishedAt ?? item.createdAt;
      return {
        type,
        title,
        markdown: text(item.markdown),
        updatedAt: updated?.toDate?.() ?? new Date(),
      };
    }
    case "deck":
      return { type, title, cards: publicCards(item.flashcards) };
    case "quiz":
      return { type, title, questions: publicQuestions(item.questions) };
  }
}

/** Removes every public link of a user (used when a demo account expires). */
export async function deletePublishedPagesOf(userId: string) {
  const entries = await adminDb()
    .collection("published")
    .where("userId", "==", userId)
    .get();
  await Promise.all(entries.docs.map((entry) => entry.ref.delete()));
}
