"use server";

import { requireUserId } from "@/lib/auth";
import { adminDb, userRef } from "@/lib/firebase-admin";
import { LIMITS, parseQuestion } from "@/lib/quiz";
import { createQuizFor } from "@/lib/workspace";
import {
  Quiz,
  QuizCreateData,
  QuizUpdateData,
  Question,
  QuestionCreateData,
  QuestionUpdateData,
} from "@/models/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const quizzes = (userId: string) => userRef(userId).collection("quizzes");

/**
 * A question in its stored shape. Whatever the client sent is validated and
 * rebuilt with only the fields its type uses (see parseQuestion).
 */
const toQuestion = (id: string, data: unknown): Question => {
  const parsed = parseQuestion(data);
  if (!parsed.question) throw new Error(parsed.error);
  return { id, ...parsed.question };
};

const questionId = (id?: string) =>
  id && UUID.test(id) ? id : crypto.randomUUID();

export const createQuiz = async (data: QuizCreateData) => {
  return createQuizFor(await requireUserId(), data);
};

export const getQuizById = async (quizId: string) => {
  const userId = await requireUserId();

  const snapshot = await quizzes(userId).doc(quizId).get();
  if (!snapshot.exists) {
    throw new Error("Quiz not found");
  }
  return JSON.stringify(snapshot.data() as Quiz);
};

/**
 * Read-modify-write of a quiz inside a transaction. Every change bumps
 * `version`, which records that the questions changed.
 */
const editQuiz = async (
  quizId: string,
  edit: (questions: Question[]) => Partial<Pick<Quiz, "title" | "questions">>
) => {
  const userId = await requireUserId();
  const ref = quizzes(userId).doc(quizId);

  await adminDb().runTransaction(async (tx) => {
    const snapshot = await tx.get(ref);
    if (!snapshot.exists) {
      throw new Error("Quiz not found");
    }
    const quiz = snapshot.data() as Quiz;
    tx.update(ref, {
      ...edit(quiz.questions || []),
      version: (quiz.version || 0) + 1,
    });
  });
};

export const updateQuiz = async (quizId: string, data: QuizUpdateData) => {
  await editQuiz(quizId, () => ({
    ...(data.title !== undefined && { title: String(data.title) }),
    ...(data.questions !== undefined && {
      questions: data.questions
        .slice(0, LIMITS.maxQuestions)
        .map((question) => toQuestion(questionId(question.id), question)),
    }),
  }));
};

export const createQuestion = async (
  quizId: string,
  data: QuestionCreateData
) => {
  // The client may pass the id it already shows optimistically.
  const question = toQuestion(questionId(data.id), data);

  await editQuiz(quizId, (questions) => {
    if (questions.length >= LIMITS.maxQuestions) {
      throw new Error("This quiz is full");
    }
    return { questions: [...questions, question] };
  });
};

export const updateQuestion = async (
  quizId: string,
  questionId: string,
  data: QuestionUpdateData
) => {
  await editQuiz(quizId, (questions) => ({
    questions: questions.map((question) =>
      question.id === questionId
        ? // Changing the type drops the fields the old type used.
          toQuestion(question.id, { ...question, ...data })
        : question
    ),
  }));
};

export const deleteQuestion = async (quizId: string, questionId: string) => {
  await editQuiz(quizId, (questions) => ({
    questions: questions.filter((question) => question.id !== questionId),
  }));
};
