"use client";

import { useMemo } from "react";
import {
  activityByDay,
  scorePoints,
  streakOf,
  today,
  weakestQuestions,
} from "@/lib/study-stats";
import {
  useAllDocuments,
  useAllQuizResults,
  useAllQuizzes,
  useStudyActivity,
} from "./use-live-data";

/**
 * Everything the study stats show, from live data: activity per day, the
 * streak, quiz scores over time and the questions missed most often.
 */
export const useStudyStats = () => {
  const activity = useStudyActivity();
  const results = useAllQuizResults();
  const { documents, isLoading: notesLoading } = useAllDocuments();
  const { quizzes, isLoading: quizzesLoading } = useAllQuizzes();

  const isLoading =
    activity === undefined ||
    results === undefined ||
    notesLoading ||
    quizzesLoading;

  return useMemo(() => {
    const todayKey = today();
    const days = activityByDay(activity ?? [], results ?? [], documents);
    return {
      isLoading,
      todayKey,
      days,
      streak: streakOf(days, todayKey),
      scores: scorePoints(results ?? [], quizzes),
      weakest: weakestQuestions(results ?? [], quizzes),
    };
  }, [isLoading, activity, results, documents, quizzes]);
};
