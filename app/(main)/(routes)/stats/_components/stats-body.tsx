"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudyStats } from "@/hooks/use-study-stats";
import { totalsFor } from "@/lib/study-stats";
import { cn } from "@/lib/utils";
import { ActivityHeatmap, HeatmapLegend } from "./activity-heatmap";
import { ScoreChart } from "./score-chart";

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

/** The periods the totals can cover; null = everything. */
const RANGES: { days: number | null; label: string; detail: string }[] = [
  { days: 1, label: "1 day", detail: "Today" },
  { days: 7, label: "7 days", detail: "Last 7 days" },
  { days: 30, label: "30 days", detail: "Last 30 days" },
  { days: null, label: "All time", detail: "All time" },
];

const Stat = ({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) => (
  <div className="flex flex-col gap-y-0.5 rounded-lg border px-4 py-3">
    <span className="section-label">{label}</span>
    <span className="text-2xl font-semibold tracking-tight">{value}</span>
    <span className="text-xs text-muted-foreground">{detail}</span>
  </div>
);

const Panel = ({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={cn("min-w-0 rounded-lg border p-4", className)}>
    <div className="mb-3 flex min-h-5 items-center justify-between gap-x-3">
      <h2 className="text-sm font-medium">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
);

export const StatsBody = () => {
  const { isLoading, todayKey, days: activity, streak, scores, weakest } =
    useStudyStats();
  // The period the totals cover.
  const [range, setRange] = useState(RANGES[1]);
  // Which quiz the score chart shows; null = all of them.
  const [quizId, setQuizId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="mt-8 flex flex-col gap-4">
        <div className="h-7" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((tile) => (
            <Skeleton
              key={tile}
              className="h-[86px] rounded-lg"
            />
          ))}
        </div>
        <Skeleton className="h-[190px] rounded-lg" />
        <Skeleton className="h-[270px] rounded-lg" />
        <Skeleton className="h-[270px] rounded-lg" />
      </div>
    );
  }

  const charted = new Map(scores.map((point) => [point.quizId, point.quizTitle]));
  const selected = quizId && charted.has(quizId) ? quizId : null;
  const points = selected
    ? scores.filter((point) => point.quizId === selected)
    : scores;

  const totals = totalsFor(activity, todayKey, range.days);

  return (
    <div className="mt-8 flex flex-col gap-4">
      <div
        role="group"
        aria-label="Period for the totals"
        className="flex h-7 gap-0.5 self-end rounded-lg bg-foreground/[0.05] p-0.5"
      >
        {RANGES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={option === range}
            onClick={() => setRange(option)}
            className="rounded-md px-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-card"
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="Study streak"
          value={days(streak.current)}
          detail={`Longest: ${days(streak.longest)}`}
        />
        <Stat
          label="Cards studied"
          value={String(totals.cards)}
          detail={range.detail}
        />
        <Stat
          label="Quizzes taken"
          value={String(totals.quizzes)}
          detail={range.detail}
        />
        <Stat
          label="Notes edited"
          value={String(totals.notes)}
          detail={range.detail}
        />
      </div>

      <Panel
        title="Activity"
        aside={<HeatmapLegend />}
      >
        <ActivityHeatmap
          days={activity}
          todayKey={todayKey}
        />
        <p className="mt-3 text-xs text-muted-foreground">
          A day counts towards the streak when you study flashcards, finish a
          quiz or edit a note.
        </p>
      </Panel>

      <Panel title="Quiz scores">
        {charted.size > 1 && (
          <div className="-mt-1 mb-4 flex flex-wrap gap-1.5">
            {[[null, "All quizzes"] as const, ...charted].map(([id, title]) => (
              <button
                key={id ?? "all"}
                type="button"
                aria-pressed={selected === id}
                onClick={() => setQuizId(id)}
                className="max-w-40 truncate rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-ring/60 aria-pressed:border-foreground/25 aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground"
              >
                {title}
              </button>
            ))}
          </div>
        )}
        {points.length ? (
          <ScoreChart points={points} />
        ) : (
          <Empty>No quiz attempts yet.</Empty>
        )}
      </Panel>

      <Panel title="Questions missed most often">
        {weakest.length ? (
          <div className="-mx-2 flex flex-col gap-y-px">
            {weakest.map((entry) => (
              <Link
                key={`${entry.quizId}:${entry.questionId}`}
                href={`/quiz/${entry.quizId}`}
                className="group flex items-center gap-x-3 rounded-md px-2 py-2 outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055]"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-y-0.5">
                  <span className="line-clamp-2 text-sm">
                    {entry.question}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {entry.quizTitle} · Missed {entry.missed} of{" "}
                    {entry.asked}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
              </Link>
            ))}
          </div>
        ) : (
          <Empty>
            {scores.length
              ? "No missed questions."
              : "No quiz attempts yet."}
          </Empty>
        )}
      </Panel>
    </div>
  );
};
