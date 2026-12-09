"use server";

import { requireUserId } from "@/lib/auth";
import { adminDb, userRef } from "@/lib/firebase-admin";
import { assertId, findPracticeQuiz } from "@/lib/practice-session";
import { PracticeQuiz, PracticeQuizResult } from "@/models/types";

const results = (userId: string) => userRef(userId).collection("quiz-results");

/**
 * Saves the user's finished practice session as a result and ends the
 * session. The result is a complete record of the attempt: the questions as
 * asked and, for each one, the user's answer, its grade and any AI feedback.
 */
export const createQuizResult = async (quizId: string) => {
  const userId = await requireUserId();

  const session = await findPracticeQuiz(userId, quizId);
  if (!session) {
    throw new Error("Practice quiz not found");
  }
  const practice = session.data() as PracticeQuiz;
  const asked = new Set(practice.questions.map((question) => question.id));

  const ref = results(userId).doc();
  const batch = adminDb().batch();
  batch.set(ref, {
    quizId: practice.quizId,
    userId,
    questions: practice.questions,
    userAnswers: practice.userAnswers.filter((answer) =>
      asked.has(answer.questionId)
    ),
    dateCreated: new Date(),
    timeStarted: practice.timeStarted,
    ...(practice.settings && { settings: practice.settings }),
  });
  batch.delete(session.ref);
  await batch.commit();
  return ref.id;
};

export const getQuizResultsByQuizId = async (quizId: string) => {
  const userId = await requireUserId();

  const snapshot = await results(userId).where("quizId", "==", quizId).get();
  if (snapshot.empty) return null;

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      ...data,
      id: doc.id,
      // Admin Timestamps can't be sent to the client; plain Dates can.
      dateCreated: data.dateCreated.toDate(),
      ...(data.timeStarted && { timeStarted: data.timeStarted.toDate() }),
    } as PracticeQuizResult;
  });
};

/** Deletes one of the user's own attempts. */
export const deleteQuizResult = async (resultId: string) => {
  const userId = await requireUserId();

  // The path is built from the session's user id, so only the signed-in
  // user's results can be reached, whatever id the client sends.
  const ref = results(userId).doc(assertId(resultId));
  if (!(await ref.get()).exists) throw new Error("Attempt not found");
  await ref.delete();
};

export const deleteQuizResults = async (quizId: string) => {
  const userId = await requireUserId();

  const snapshot = await results(userId).where("quizId", "==", quizId).get();
  await Promise.all(snapshot.docs.map((doc) => doc.ref.delete()));
};
