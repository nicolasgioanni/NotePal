import "server-only";

import { adminDb, userRef } from "@/lib/firebase-admin";
import type { PracticeQuiz, UserAnswer } from "@/models/types";

// Server-side access to practice sessions, shared by the server actions in
// db/firebase/practice-quiz.ts and the AI grading route. Not a "use server"
// file: these take a user id, so they must never be callable from the client.

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Ids from the client end up in document paths, so check their shape. */
export const assertId = (id: unknown): string => {
  if (typeof id !== "string" || !ID.test(id)) throw new Error("Invalid id");
  return id;
};

export const practiceQuizzes = (userId: string) =>
  userRef(userId).collection("practice-quizzes");

/**
 * The user's practice session for a quiz (there is at most one). New sessions
 * use the quiz id as their document id; older ones have a random id and are
 * found by their `quizId` field.
 */
export const findPracticeQuiz = async (userId: string, quizId: string) => {
  const direct = await practiceQuizzes(userId).doc(assertId(quizId)).get();
  if (direct.exists) return direct;
  const legacy = await practiceQuizzes(userId)
    .where("quizId", "==", quizId)
    .limit(1)
    .get();
  return legacy.docs[0];
};

/**
 * Records the answer to one question of a session. The first answer to a
 * question stands: answering again returns the saved one.
 */
export const saveAnswer = async (
  userId: string,
  quizId: string,
  answer: UserAnswer
): Promise<UserAnswer> => {
  const found = await findPracticeQuiz(userId, quizId);
  if (!found) throw new Error("Practice quiz not found");

  return adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(found.ref);
    if (!snapshot.exists) throw new Error("Practice quiz not found");
    const userAnswers = (snapshot.data() as PracticeQuiz).userAnswers ?? [];

    const existing = userAnswers.find(
      (saved) => saved.questionId === answer.questionId
    );
    if (existing) return existing;

    tx.update(found.ref, { userAnswers: [...userAnswers, answer] });
    return answer;
  });
};
