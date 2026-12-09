"use server";

import { requireUserId } from "@/lib/auth";
import { userRef } from "@/lib/firebase-admin";
import {
  assertId,
  findPracticeQuiz,
  practiceQuizzes,
  saveAnswer,
} from "@/lib/practice-session";
import {
  DEFAULT_PRACTICE_SETTINGS,
  gradeAnswer,
  hasOptions,
  isAnswered,
  missedQuestionIds,
  optionsFor,
  parsePracticeSettings,
  questionType,
  shuffle,
  toUserAnswer,
  type QuizResponse,
} from "@/lib/quiz";
import {
  AnswerGrade,
  PracticeQuiz,
  PracticeQuizResult,
  PracticeQuizUpdateData,
  PracticeSettings,
  Question,
  Quiz,
  UserAnswer,
} from "@/models/types";

/** The questions a new session asks, given how it was started. */
const pickQuestions = async (
  userId: string,
  quizId: string,
  settings: PracticeSettings
) => {
  const quizSnapshot = await userRef(userId)
    .collection("quizzes")
    .doc(quizId)
    .get();
  if (!quizSnapshot.exists) throw new Error("Quiz not found");
  let questions = (quizSnapshot.data() as Quiz).questions ?? [];

  if (settings.onlyMissed) {
    const results = userRef(userId).collection("quiz-results");
    let result: PracticeQuizResult | undefined;
    if (settings.resultId) {
      const snapshot = await results.doc(settings.resultId).get();
      result = snapshot.data() as PracticeQuizResult | undefined;
    } else {
      const snapshot = await results.where("quizId", "==", quizId).get();
      result = snapshot.docs
        .map((doc) => doc.data())
        .sort(
          (a, b) => b.dateCreated.toMillis() - a.dateCreated.toMillis()
        )[0] as PracticeQuizResult | undefined;
    }
    if (!result || result.quizId !== quizId) throw new Error("No result found");
    const missed = new Set(missedQuestionIds(result));
    // The quiz's current version of each missed question (it may have been
    // edited or deleted since).
    questions = questions.filter((question) => missed.has(question.id));
  }

  if (settings.shuffleQuestions) questions = shuffle(questions);
  if (settings.count) questions = questions.slice(0, settings.count);
  if (questions.length === 0) throw new Error("No questions to practise");

  // Fix the order of the options for the whole session, so resuming (and the
  // result) shows them the way they were asked.
  return questions.map((question): Question => {
    if (!hasOptions(questionType(question))) return question;
    return { ...question, options: optionsFor(question, settings.shuffleAnswers) };
  });
};

/**
 * Starts a practice session with the given options, replacing the one in
 * progress (if any). Returns the session as JSON.
 */
export const startPracticeQuiz = async (quizId: string, options?: unknown) => {
  const userId = await requireUserId();
  assertId(quizId);
  const settings = parsePracticeSettings(options);

  const practiceQuiz: PracticeQuiz = {
    quizId,
    userId,
    currentQuestionIndex: 0,
    questions: await pickQuestions(userId, quizId, settings),
    userAnswers: [],
    timeStarted: new Date(),
    settings,
  };

  const existing = await findPracticeQuiz(userId, quizId);
  if (existing && existing.id !== quizId) await existing.ref.delete();
  await practiceQuizzes(userId).doc(quizId).set(practiceQuiz);
  return JSON.stringify(practiceQuiz);
};

export const getPracticeQuizByQuizId = async (quizId: string) => {
  const userId = await requireUserId();

  const practiceQuiz = await findPracticeQuiz(userId, quizId);
  if (!practiceQuiz) return null;
  return JSON.stringify(practiceQuiz.data() as PracticeQuiz);
};

/** The session in progress, or a new one with the default options. */
export const getOrCreatePracticeQuiz = async (quizId: string) => {
  const userId = await requireUserId();

  const existing = await findPracticeQuiz(userId, quizId);
  if (existing) return JSON.stringify(existing.data() as PracticeQuiz);

  const practiceQuiz: PracticeQuiz = {
    quizId,
    userId,
    currentQuestionIndex: 0,
    questions: await pickQuestions(userId, quizId, DEFAULT_PRACTICE_SETTINGS),
    userAnswers: [],
    timeStarted: new Date(),
    settings: DEFAULT_PRACTICE_SETTINGS,
  };
  // create() fails if a parallel call got there first; use that session.
  const ref = practiceQuizzes(userId).doc(quizId);
  await ref.create(practiceQuiz).catch(() => undefined);
  return JSON.stringify((await ref.get()).data() as PracticeQuiz);
};

/**
 * Grades the user's answer to one question on the server and saves it with
 * the session. Short answers are graded by the AI route instead
 * (app/api/grade-answer); if that is unavailable the user compares their
 * answer with the model answer and passes `selfGrade`.
 */
export const submitPracticeAnswer = async (
  quizId: string,
  questionId: string,
  response: QuizResponse,
  selfGrade?: AnswerGrade
): Promise<UserAnswer> => {
  const userId = await requireUserId();

  const session = await findPracticeQuiz(userId, quizId);
  if (!session) throw new Error("Practice quiz not found");
  const question = (session.data() as PracticeQuiz).questions.find(
    (candidate) => candidate.id === questionId
  );
  if (!question) throw new Error("Question not found");

  const given: QuizResponse = {
    answer: typeof response?.answer === "string" ? response.answer : undefined,
    answers: Array.isArray(response?.answers)
      ? response.answers.filter((value) => typeof value === "string")
      : undefined,
  };
  if (!isAnswered(question, given)) throw new Error("No answer given");

  let answer = gradeAnswer(question, given);
  if (!answer) {
    if (selfGrade !== "correct" && selfGrade !== "incorrect") {
      throw new Error("Short answers are graded by /api/grade-answer");
    }
    answer = toUserAnswer(question, given, selfGrade);
  }
  return saveAnswer(userId, quizId, answer);
};

/** Moves the session to another question. Answers are saved separately. */
export const updatePracticeQuiz = async (
  quizId: string,
  data: PracticeQuizUpdateData
) => {
  const userId = await requireUserId();

  const practiceQuiz = await findPracticeQuiz(userId, quizId);
  if (!practiceQuiz) {
    throw new Error("Practice quiz not found");
  }

  const index = data.currentQuestionIndex;
  const count = (practiceQuiz.data() as PracticeQuiz).questions.length;
  if (!Number.isInteger(index) || index! < 0 || index! >= count) {
    throw new Error("Invalid question index");
  }
  await practiceQuiz.ref.update({ currentQuestionIndex: index });
};

export const deletePracticeQuiz = async (quizId: string) => {
  const userId = await requireUserId();

  const practiceQuiz = await findPracticeQuiz(userId, quizId);
  await practiceQuiz?.ref.delete();
};

/** Starts the session over with the same questions. */
export const resetPracticeQuiz = async (quizId: string) => {
  const userId = await requireUserId();

  const practiceQuiz = await findPracticeQuiz(userId, quizId);
  await practiceQuiz?.ref.update({
    currentQuestionIndex: 0,
    timeStarted: new Date(),
    userAnswers: [],
  });
};
