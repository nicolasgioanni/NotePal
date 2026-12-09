import "server-only";

import { z } from "zod";
import type * as schemas from "@/lib/api/schemas";
import { questionType } from "@/lib/quiz";
import { millis } from "@/lib/workspace";
import type { Document, FlashcardDeck, Folder, Quiz } from "@/models/types";

// Firestore documents → the API's JSON. Only the listed fields leave the
// server, whatever else a document holds.

type WithId<T> = T & { id: string };

const iso = (value: unknown) => new Date(millis(value)).toISOString();

export const noteSummary = (
  note: WithId<Document>
): z.infer<typeof schemas.noteSummary> => ({
  id: note.id,
  title: note.title || "Untitled",
  folder_id: note.parentFolderId ?? null,
  favorite: !!note.favoritedAt,
  icon: note.icon ?? null,
  characters: note.markdown?.length ?? 0,
  created_at: iso(note.createdAt),
  updated_at: note.updatedAt ? iso(note.updatedAt) : null,
});

export const note = (item: WithId<Document>): z.infer<typeof schemas.note> => ({
  ...noteSummary(item),
  markdown: item.markdown ?? "",
});

export const folder = (item: WithId<Folder>): z.infer<typeof schemas.folder> => ({
  id: item.id,
  title: item.title || "Untitled",
  parent_folder_id: item.parentFolderId ?? null,
  icon: item.icon ?? null,
  created_at: iso(item.createdAt),
});

export const deckSummary = (
  item: WithId<FlashcardDeck>
): z.infer<typeof schemas.deckSummary> => ({
  id: item.id,
  title: item.title || "Untitled",
  folder_id: item.parentFolderId ?? null,
  favorite: !!item.favoritedAt,
  icon: item.icon ?? null,
  card_count: item.flashcards?.length ?? 0,
  created_at: iso(item.createdAt),
});

export const deck = (item: WithId<FlashcardDeck>): z.infer<typeof schemas.deck> => ({
  ...deckSummary(item),
  cards: (item.flashcards ?? []).map(({ id, front, back }) => ({ id, front, back })),
});

export const quizSummary = (
  item: WithId<Quiz>
): z.infer<typeof schemas.quizSummary> => ({
  id: item.id,
  title: item.title || "Untitled",
  folder_id: item.parentFolderId ?? null,
  favorite: !!item.favoritedAt,
  icon: item.icon ?? null,
  question_count: item.questions?.length ?? 0,
  created_at: iso(item.createdAt),
});

export const quiz = (item: WithId<Quiz>): z.infer<typeof schemas.quiz> => ({
  ...quizSummary(item),
  questions: (item.questions ?? []).map((question) => ({
    id: question.id,
    type: questionType(question),
    question: question.question,
    answer: question.answer,
    false_answers: question.false_answers ?? [],
    ...(question.answers && { answers: question.answers }),
    ...(question.accepted_answers && {
      accepted_answers: question.accepted_answers,
    }),
    ...(question.explanation && { explanation: question.explanation }),
  })),
});
