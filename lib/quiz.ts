import { z } from "zod";
import type {
  AnswerGrade,
  PracticeSettings,
  Question,
  QuestionType,
  UserAnswer,
} from "@/models/types";

// Everything about quiz questions that the browser and the server must agree
// on: the question types, validating a question, the order options are shown
// in, grading an answer and scoring a result. No I/O in here.

export const QUESTION_TYPES: {
  type: QuestionType;
  label: string;
  description: string;
}[] = [
  {
    type: "multiple_choice",
    label: "Multiple choice",
    description: "One correct option",
  },
  {
    type: "true_false",
    label: "True / false",
    description: "A statement that is true or false",
  },
  {
    type: "multiple_select",
    label: "Multiple select",
    description: "Several correct options",
  },
  {
    type: "fill_blank",
    label: "Fill in the blank",
    description: "Type the missing word or phrase",
  },
  {
    type: "short_answer",
    label: "Short answer",
    description: "A written answer, graded by AI",
  },
];

const TYPES = QUESTION_TYPES.map(({ type }) => type) as [
  QuestionType,
  ...QuestionType[],
];

export const isQuestionType = (value: unknown): value is QuestionType =>
  TYPES.includes(value as QuestionType);

export const typeLabel = (type: QuestionType) =>
  QUESTION_TYPES.find((entry) => entry.type === type)!.label;

/**
 * A question's type. Quizzes made before types existed have none: they are
 * multiple choice, or true/false when the options are just True and False.
 */
export const questionType = (question: Question): QuestionType => {
  if (isQuestionType(question.type)) return question.type;
  const options = [question.answer, ...(question.false_answers ?? [])]
    .map((option) => option.toLowerCase())
    .sort();
  return options.join("|") === "false|true" ? "true_false" : "multiple_choice";
};

export const hasOptions = (type: QuestionType) =>
  type === "multiple_choice" ||
  type === "true_false" ||
  type === "multiple_select";

/** Text of the blank in a fill-in-the-blank question. */
export const BLANK = "_____";

// --- Validation ---

export const LIMITS = {
  question: 500,
  option: 300,
  blankAnswer: 120,
  modelAnswer: 1000,
  explanation: 600,
  /** Options shown for a multiple choice / multiple select question. */
  maxOptions: 6,
  maxAccepted: 5,
  /** Length of an answer the user types while practising. */
  response: 2000,
  maxQuestions: 100,
};

const questionInput = z.object({
  type: z.enum(TYPES).optional(),
  question: z.string().trim().min(1, "Write the question.").max(LIMITS.question),
  answer: z.string().trim().max(LIMITS.modelAnswer).optional(),
  false_answers: z.array(z.string().trim().max(LIMITS.option)).max(12).optional(),
  answers: z.array(z.string().trim().max(LIMITS.option)).max(12).optional(),
  accepted_answers: z
    .array(z.string().trim().max(LIMITS.blankAnswer))
    .max(12)
    .optional(),
  explanation: z.string().trim().max(LIMITS.explanation).optional(),
});

/** Non-empty values, without repeats (ignoring case). */
const unique = (values: string[] = [], exclude: string[] = []) => {
  const seen = new Set(exclude.map((value) => value.toLowerCase()));
  return values.filter((value) => {
    const key = value.toLowerCase();
    if (!value || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

type ParsedQuestion =
  | { question: Omit<Question, "id">; error?: undefined }
  | { question?: undefined; error: string };

/**
 * Validates a question from a form, a server action argument or the AI and
 * returns it in its stored shape, with only the fields its type uses. Used
 * on the server for every question that is saved.
 */
export const parseQuestion = (input: unknown): ParsedQuestion => {
  const parsed = questionInput.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid question." };
  }
  const data = parsed.data;
  const type = data.type ?? "multiple_choice";
  const answer = data.answer ?? "";
  const explanation = data.explanation
    ? { explanation: data.explanation }
    : {};
  const base = { type, question: data.question };

  switch (type) {
    case "multiple_choice": {
      if (!answer) return { error: "Add the correct answer." };
      if (answer.length > LIMITS.option) return { error: "The answer is too long." };
      const false_answers = unique(data.false_answers, [answer]);
      if (false_answers.length === 0) {
        return { error: "Add at least one wrong option." };
      }
      if (false_answers.length + 1 > LIMITS.maxOptions) {
        return { error: `Use at most ${LIMITS.maxOptions} options.` };
      }
      return { question: { ...base, answer, false_answers, ...explanation } };
    }
    case "true_false": {
      const value = answer.toLowerCase();
      if (value !== "true" && value !== "false") {
        return { error: "Choose True or False." };
      }
      const isTrue = value === "true";
      return {
        question: {
          ...base,
          answer: isTrue ? "True" : "False",
          false_answers: [isTrue ? "False" : "True"],
          ...explanation,
        },
      };
    }
    case "multiple_select": {
      const answers = unique(data.answers);
      if (answers.length === 0) {
        return { error: "Mark at least one option as correct." };
      }
      const false_answers = unique(data.false_answers, answers);
      if (false_answers.length === 0) {
        return { error: "Add at least one wrong option." };
      }
      if (answers.length + false_answers.length > LIMITS.maxOptions) {
        return { error: `Use at most ${LIMITS.maxOptions} options.` };
      }
      return {
        question: {
          ...base,
          answer: answers.join(", "),
          answers,
          false_answers,
          ...explanation,
        },
      };
    }
    case "fill_blank": {
      if (!answer) return { error: "Add the answer that fills the blank." };
      if (answer.length > LIMITS.blankAnswer) {
        return { error: "The answer is too long." };
      }
      const accepted_answers = unique(data.accepted_answers, [answer]).slice(
        0,
        LIMITS.maxAccepted
      );
      return {
        question: {
          ...base,
          answer,
          false_answers: [],
          ...(accepted_answers.length > 0 && { accepted_answers }),
          ...explanation,
        },
      };
    }
    case "short_answer": {
      if (!answer) return { error: "Add a model answer to grade against." };
      return {
        question: { ...base, answer, false_answers: [], ...explanation },
      };
    }
  }
};

// --- Options and their order ---

/** Fisher-Yates shuffle; pass `random` to make it repeatable. */
export const shuffle = <T>(items: T[], random: () => number = Math.random) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/** A repeatable random number generator (mulberry32) seeded by a string. */
const seededRandom = (seed: string) => {
  let state = 0;
  for (let i = 0; i < seed.length; i++) {
    state = (Math.imul(state, 31) + seed.charCodeAt(i)) | 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * The options to show for a question, in order. A practice session stores
 * its own order (`question.options`). Without one the order is fixed per
 * question: it looks mixed but is the same every time, so the correct answer
 * isn't always first.
 */
export const optionsFor = (question: Question, shuffled = false): string[] => {
  const type = questionType(question);
  if (!hasOptions(type)) return [];
  if (type === "true_false") return ["True", "False"];
  if (question.options?.length && !shuffled) return question.options;

  const correct =
    type === "multiple_select" ? (question.answers ?? []) : [question.answer];
  const all = [...correct, ...(question.false_answers ?? [])];
  return shuffle(all, shuffled ? Math.random : seededRandom(question.id));
};

export const correctAnswers = (question: Question): string[] =>
  questionType(question) === "multiple_select"
    ? (question.answers ?? [])
    : [question.answer];

// --- Grading ---

/** What the user entered for a question. */
export interface QuizResponse {
  answer?: string;
  answers?: string[];
}

/** Lower case, no accents or punctuation, single spaces, no leading article. */
export const normalizeAnswer = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(a|an|the) (?=\S)/, "");

export const isAnswered = (question: Question, response: QuizResponse) =>
  questionType(question) === "multiple_select"
    ? (response.answers?.length ?? 0) > 0
    : (response.answer?.trim().length ?? 0) > 0;

export const toUserAnswer = (
  question: Question,
  response: QuizResponse,
  grade: AnswerGrade,
  feedback?: string
): UserAnswer => {
  const answers =
    questionType(question) === "multiple_select"
      ? unique(response.answers).slice(0, 12)
      : undefined;
  return {
    questionId: question.id,
    answer: (answers
      ? answers.join(", ")
      : (response.answer ?? "").trim()
    ).slice(0, LIMITS.response),
    ...(answers && { answers }),
    correct: grade === "correct",
    grade,
    ...(feedback && { feedback }),
  };
};

/**
 * Grades an answer. Short answers can't be graded here (the AI does that, see
 * app/api/grade-answer), so they return null.
 */
export const gradeAnswer = (
  question: Question,
  response: QuizResponse
): UserAnswer | null => {
  const type = questionType(question);
  let grade: AnswerGrade;

  switch (type) {
    case "short_answer":
      return null;
    case "multiple_select": {
      const correct = new Set(question.answers ?? []);
      const picked = unique(response.answers);
      const right = picked.filter((option) => correct.has(option)).length;
      const wrong = picked.length - right;
      // Part marks for picking some of the correct options and no wrong one.
      if (wrong === 0 && right === correct.size) grade = "correct";
      else if (wrong === 0 && right > 0) grade = "partial";
      else grade = "incorrect";
      break;
    }
    case "fill_blank": {
      const given = normalizeAnswer(response.answer ?? "");
      const accepted = [question.answer, ...(question.accepted_answers ?? [])];
      grade =
        given !== "" &&
        accepted.some((answer) => normalizeAnswer(answer) === given)
          ? "correct"
          : "incorrect";
      break;
    }
    default:
      grade = response.answer === question.answer ? "correct" : "incorrect";
  }

  return toUserAnswer(question, response, grade);
};

/** Old results only stored `correct`. */
export const gradeOf = (answer?: UserAnswer): AnswerGrade | undefined =>
  answer && (answer.grade ?? (answer.correct ? "correct" : "incorrect"));

// --- Scores ---

export interface QuizScore {
  total: number;
  correct: number;
  partial: number;
  incorrect: number;
  /** 0-100; a partially correct answer counts as half. */
  percent: number;
}

/** Scores a practice session or a result. Unanswered questions count as wrong. */
export const scoreOf = (attempt: {
  questions: Question[];
  userAnswers: UserAnswer[];
}): QuizScore => {
  const answers = new Map(
    attempt.userAnswers.map((answer) => [answer.questionId, answer])
  );
  let correct = 0;
  let partial = 0;
  attempt.questions.forEach((question) => {
    const grade = gradeOf(answers.get(question.id));
    if (grade === "correct") correct++;
    else if (grade === "partial") partial++;
  });
  const total = attempt.questions.length;
  return {
    total,
    correct,
    partial,
    incorrect: total - correct - partial,
    percent: total ? Math.round(((correct + partial / 2) / total) * 100) : 0,
  };
};

/** Ids of the questions that weren't answered fully correctly. */
export const missedQuestionIds = (attempt: {
  questions: Question[];
  userAnswers: UserAnswer[];
}) => {
  const answers = new Map(
    attempt.userAnswers.map((answer) => [answer.questionId, answer])
  );
  return attempt.questions
    .filter((question) => gradeOf(answers.get(question.id)) !== "correct")
    .map((question) => question.id);
};

// --- Practice settings ---

export const DEFAULT_PRACTICE_SETTINGS: PracticeSettings = {
  shuffleQuestions: false,
  shuffleAnswers: true,
  count: null,
  onlyMissed: false,
};

/** Settings from the client, reduced to known fields with valid values. */
export const parsePracticeSettings = (input: unknown): PracticeSettings => {
  const data = (input ?? {}) as Partial<PracticeSettings>;
  const count = Number(data.count);
  return {
    shuffleQuestions:
      typeof data.shuffleQuestions === "boolean"
        ? data.shuffleQuestions
        : DEFAULT_PRACTICE_SETTINGS.shuffleQuestions,
    shuffleAnswers:
      typeof data.shuffleAnswers === "boolean"
        ? data.shuffleAnswers
        : DEFAULT_PRACTICE_SETTINGS.shuffleAnswers,
    count:
      Number.isInteger(count) && count > 0
        ? Math.min(count, LIMITS.maxQuestions)
        : null,
    onlyMissed: data.onlyMissed === true,
    ...(typeof data.resultId === "string" &&
      /^[A-Za-z0-9_-]{1,64}$/.test(data.resultId) && {
        resultId: data.resultId,
      }),
  };
};
