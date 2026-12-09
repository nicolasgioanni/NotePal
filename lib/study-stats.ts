import { gradeOf, scoreOf } from "@/lib/quiz";
import { toMillis } from "@/lib/utils";
import type {
  Document,
  PracticeQuizResult,
  Quiz,
  StudyActivity,
} from "@/models/types";

// Study stats, worked out in the browser from what is already stored: quiz
// results, the notes' created/edited dates and the flashcard count per day
// (users/{uid}/activity). Days are the user's local days. No I/O in here.

/** "YYYY-MM-DD" in the local time zone. */
export const dayKey = (date: Date | number) => {
  const d = new Date(date);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Local midnight of a day key. */
export const dayDate = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const addDays = (key: string, days: number) => {
  const date = dayDate(key);
  date.setDate(date.getDate() + days);
  return dayKey(date);
};

export const today = () => dayKey(Date.now());

/** What was done on one day. */
export interface DayActivity {
  /** Flashcards gone through in study mode. */
  cards: number;
  /** Quiz attempts finished. */
  quizzes: number;
  /** Notes created or edited (each note counts on its latest edit's day). */
  notes: number;
}

export type ActivityDays = Map<string, DayActivity>;

const NO_ACTIVITY: DayActivity = { cards: 0, quizzes: 0, notes: 0 };

export const activityOn = (days: ActivityDays, key: string) =>
  days.get(key) ?? NO_ACTIVITY;

export const isActive = (day: DayActivity) =>
  day.cards + day.quizzes + day.notes > 0;

export const activityByDay = (
  activity: StudyActivity[],
  results: PracticeQuizResult[],
  documents: Document[]
): ActivityDays => {
  const days: ActivityDays = new Map();
  const add = (key: string, field: keyof DayActivity, count = 1) => {
    if (count <= 0) return;
    const day = days.get(key) ?? { ...NO_ACTIVITY };
    day[field] += count;
    days.set(key, day);
  };

  activity.forEach((day) => add(day.id, "cards", day.cards));
  results.forEach((result) => add(dayKey(result.dateCreated), "quizzes"));
  documents.forEach((note) => {
    const noteDays = new Set(
      [toMillis(note.createdAt), toMillis(note.updatedAt)]
        .filter((millis) => millis > 0)
        .map(dayKey)
    );
    noteDays.forEach((key) => add(key, "notes"));
  });
  return days;
};

/** "12 cards, 1 quiz, 2 notes", or "No activity". */
export const describeDay = (day: DayActivity) => {
  const part = (count: number, unit: string, plural = `${unit}s`) =>
    count > 0 ? `${count} ${count === 1 ? unit : plural}` : null;
  const parts = [
    part(day.cards, "card"),
    part(day.quizzes, "quiz", "quizzes"),
    part(day.notes, "note"),
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "No activity";
};

/** 0 (nothing) to 4 (a lot): the shade of a day in the calendar. */
export const activityLevel = (day: DayActivity) => {
  // A finished quiz is several questions' worth of work.
  const amount = day.cards + day.quizzes * 5 + day.notes;
  if (amount === 0) return 0;
  if (amount <= 3) return 1;
  if (amount <= 10) return 2;
  if (amount <= 25) return 3;
  return 4;
};

/**
 * Consecutive active days. The current streak ends today, or yesterday if
 * nothing has been done yet today (the day isn't over).
 */
export const streakOf = (days: ActivityDays, todayKey: string) => {
  const active = (key: string) => isActive(activityOn(days, key));

  let current = 0;
  let key = active(todayKey) ? todayKey : addDays(todayKey, -1);
  while (active(key)) {
    current++;
    key = addDays(key, -1);
  }

  let longest = 0;
  let run = 0;
  let previous: string | undefined;
  [...days.keys()]
    .filter((day) => day <= todayKey && active(day))
    .sort()
    .forEach((day) => {
      run = previous && addDays(previous, 1) === day ? run + 1 : 1;
      longest = Math.max(longest, run);
      previous = day;
    });

  return { current, longest };
};

/** Totals for the last `count` days, today included (null = all time). */
export const totalsFor = (
  days: ActivityDays,
  todayKey: string,
  count: number | null
) => {
  const from = count === null ? "" : addDays(todayKey, -(count - 1));
  const totals = { ...NO_ACTIVITY };
  days.forEach((day, key) => {
    if (key < from || key > todayKey) return;
    totals.cards += day.cards;
    totals.quizzes += day.quizzes;
    totals.notes += day.notes;
  });
  return totals;
};

/** One finished attempt, as a point on the score chart. */
export interface ScorePoint {
  resultId: string;
  quizId: string;
  quizTitle: string;
  percent: number;
  date: Date;
}

/**
 * Scores over time, oldest first, for quizzes that still exist. Retries of
 * only the missed questions are left out: a few questions at 100% would
 * read as a jump.
 */
export const scorePoints = (
  results: PracticeQuizResult[],
  quizzes: Quiz[]
): ScorePoint[] => {
  const titles = new Map(quizzes.map((quiz) => [quiz.id, quiz.title]));
  return results
    .filter(
      (result) => titles.has(result.quizId) && !result.settings?.onlyMissed
    )
    .sort((a, b) => a.dateCreated.getTime() - b.dateCreated.getTime())
    .map((result) => ({
      resultId: result.id!,
      quizId: result.quizId,
      quizTitle: titles.get(result.quizId)!,
      percent: scoreOf(result).percent,
      date: result.dateCreated,
    }));
};

export interface WeakQuestion {
  quizId: string;
  quizTitle: string;
  questionId: string;
  question: string;
  /** Times it was asked, and times it wasn't answered fully correctly. */
  asked: number;
  missed: number;
}

/**
 * The questions missed most often across every attempt, most missed first.
 * Only questions still in their quiz are listed, so each one can be opened.
 */
export const weakestQuestions = (
  results: PracticeQuizResult[],
  quizzes: Quiz[],
  limit = 5
): WeakQuestion[] => {
  const byId = new Map(quizzes.map((quiz) => [quiz.id, quiz]));
  const tally = new Map<string, WeakQuestion>();

  results.forEach((result) => {
    const quiz = byId.get(result.quizId);
    if (!quiz) return;
    const answers = new Map(
      result.userAnswers.map((answer) => [answer.questionId, answer])
    );
    result.questions.forEach((asked) => {
      const current = quiz.questions.find((q) => q.id === asked.id);
      if (!current) return;
      const key = `${quiz.id}:${asked.id}`;
      const entry = tally.get(key) ?? {
        quizId: quiz.id!,
        quizTitle: quiz.title,
        questionId: asked.id,
        question: current.question,
        asked: 0,
        missed: 0,
      };
      entry.asked++;
      if (gradeOf(answers.get(asked.id)) !== "correct") entry.missed++;
      tally.set(key, entry);
    });
  });

  return [...tally.values()]
    .filter((entry) => entry.missed > 0)
    .sort(
      (a, b) => b.missed - a.missed || b.missed / b.asked - a.missed / a.asked
    )
    .slice(0, limit);
};
