"use client";

import { useRouter } from "next/navigation";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import type { ScorePoint } from "@/lib/study-stats";

/** The latest attempts shown; more than this and the points run together. */
const MAX_POINTS = 30;

const chartConfig = {
  percent: { label: "Score", color: "hsl(var(--brand))" },
} satisfies ChartConfig;

const dayFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

const ScoreTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ScorePoint }[];
}) => {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <div className="font-medium">
        {point.quizTitle} · {point.percent}%
      </div>
      <div className="text-muted-foreground">{dayFormat.format(point.date)}</div>
    </div>
  );
};

/**
 * Quiz scores in the order the attempts were made, on a fixed 0-100% scale
 * (shadcn/ui's chart, which is Recharts). Clicking a point opens its attempt.
 */
export const ScoreChart = ({ points: all }: { points: ScorePoint[] }) => {
  const router = useRouter();
  const points = all.slice(-MAX_POINTS).map((point, index) => ({
    ...point,
    index,
  }));
  const last = points.length - 1;

  return (
    <ChartContainer
      config={chartConfig}
      role="img"
      aria-label={`Quiz scores over ${points.length} ${
        points.length === 1 ? "attempt" : "attempts"
      }: ${points.map((point) => `${point.percent}%`).join(", ")}`}
      className="aspect-auto h-60 w-full [&_.recharts-surface]:cursor-pointer"
    >
      <LineChart
        data={points}
        margin={{ top: 20, right: 16, bottom: 0, left: 0 }}
        onClick={(state) => {
          const point = state?.activePayload?.[0]?.payload as
            | ScorePoint
            | undefined;
          if (point) {
            router.push(`/quiz/results/${point.quizId}/${point.resultId}`);
          }
        }}
      >
        <CartesianGrid vertical={false} />
        <YAxis
          domain={[0, 100]}
          ticks={[0, 50, 100]}
          tickFormatter={(value: number) => `${value}%`}
          tickLine={false}
          axisLine={false}
          width={40}
        />
        <XAxis
          dataKey="index"
          tickFormatter={(index: number) =>
            points[index] ? dayFormat.format(points[index].date) : ""
          }
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval="preserveStartEnd"
          minTickGap={24}
          padding={{ left: 12, right: 12 }}
        />
        <ChartTooltip
          cursor={{ strokeDasharray: "3 3" }}
          content={<ScoreTooltip />}
        />
        <Line
          dataKey="percent"
          type="linear"
          stroke="var(--color-percent)"
          strokeWidth={2}
          isAnimationActive={false}
          dot={{ r: 4, fill: "var(--color-percent)", strokeWidth: 0 }}
          activeDot={{ r: 6 }}
          // The latest score is the one labelled on the chart.
          label={({ x, y, index, value }) =>
            index === last ? (
              <text
                x={x}
                y={y - 10}
                textAnchor="end"
                className="fill-foreground text-xs font-medium"
              >
                {value}%
              </text>
            ) : (
              <g />
            )
          }
        />
      </LineChart>
    </ChartContainer>
  );
};
