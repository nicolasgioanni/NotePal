"use client";

import { TooltipPortal } from "@radix-ui/react-tooltip";
import { useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  activityLevel,
  activityOn,
  addDays,
  dayDate,
  describeDay,
  type ActivityDays,
  type DayActivity,
} from "@/lib/study-stats";
import { cn } from "@/lib/utils";

/** A year of weeks; as many of the latest as fit the width are seen. */
const WEEKS = 53;

/** One hue, light to dark: the shade for each activity level (0-4). */
export const LEVEL_SHADES = [
  "bg-foreground/[0.06]",
  "bg-brand/25",
  "bg-brand/50",
  "bg-brand/75",
  "bg-brand",
];

const monthFormat = new Intl.DateTimeFormat(undefined, { month: "short" });
const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
});

interface ActivityHeatmapProps {
  days: ActivityDays;
  todayKey: string;
}

/**
 * A calendar of the past year: one column per week (Sunday first), one
 * square per day, darker the more was studied. The latest week is on the
 * right; on a narrow screen the oldest weeks are cut off.
 */
export const ActivityHeatmap = ({ days, todayKey }: ActivityHeatmapProps) => {
  const [tooltips, setTooltips] = useState<HTMLDivElement | null>(null);
  const firstDay = addDays(
    todayKey,
    -(dayDate(todayKey).getDay() + (WEEKS - 1) * 7)
  );
  const weeks = Array.from({ length: WEEKS }, (_week, week) =>
    Array.from({ length: 7 }, (_day, day) =>
      addDays(firstDay, week * 7 + day)
    ).filter((key) => key <= todayKey)
  );

  return (
    <div className="flex gap-x-2">
      <div
        aria-hidden
        className="mt-5 grid shrink-0 grid-rows-7 gap-[3px] text-[10px] leading-[13px] text-muted-foreground"
      >
        {["", "Mon", "", "Wed", "", "Fri", ""].map((label, row) => (
          <span
            key={row}
            className="h-[13px]"
          >
            {label}
          </span>
        ))}
      </div>
      <div
        role="img"
        aria-label="Study activity by day over the past year"
        className="flex min-w-0 flex-1 justify-end gap-x-[3px] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_28px)]"
      >
        {weeks.map((week, index) => {
          const month = dayDate(week[0]).getMonth();
          const newMonth =
            index > 0 && dayDate(weeks[index - 1][0]).getMonth() !== month;
          return (
            <div
              key={week[0]}
              className="flex shrink-0 flex-col gap-y-[3px]"
            >
              <span className="h-4 w-[13px] overflow-visible whitespace-nowrap text-[10px] leading-4 text-muted-foreground">
                {newMonth && monthFormat.format(dayDate(week[0]))}
              </span>
              {week.map((key) => (
                <Day
                  key={key}
                  date={key}
                  activity={activityOn(days, key)}
                  today={key === todayKey}
                  tooltips={tooltips}
                />
              ))}
            </div>
          );
        })}
      </div>
      {/* The tooltips are drawn in here: outside the calendar, which clips
          what overflows it, and where the pointer goes through them. A
          day's tooltip covers the days above it, and would otherwise take
          the pointer from them, so that moving up showed no tooltip. */}
      <div
        ref={setTooltips}
        className="pointer-events-none absolute"
      />
    </div>
  );
};

interface DayProps {
  date: string;
  activity: DayActivity;
  today: boolean;
  /** The element the tooltip is drawn in. */
  tooltips: HTMLElement | null;
}

/** One day's square, with its tooltip. */
const Day = ({ date, activity, today, tooltips }: DayProps) => {
  // The tooltip's state is kept here because, left to keep its own, it
  // stays shut when its day is hovered again while it is fading out.
  const [open, setOpen] = useState(false);

  return (
    <Tooltip
      open={open}
      onOpenChange={setOpen}
      delayDuration={0}
      disableHoverableContent
    >
      <TooltipTrigger asChild>
        <span
          className={cn(
            "h-[13px] w-[13px] rounded-[3px]",
            LEVEL_SHADES[activityLevel(activity)],
            today && "ring-1 ring-foreground/40"
          )}
        />
      </TooltipTrigger>
      <TooltipPortal container={tooltips}>
        <TooltipContent collisionPadding={8}>
          <span className="text-white/60">
            {dateFormat.format(dayDate(date))}
          </span>{" "}
          {describeDay(activity)}
        </TooltipContent>
      </TooltipPortal>
    </Tooltip>
  );
};

/** "Less ▢▢▢▢▢ More" */
export const HeatmapLegend = () => (
  <div
    aria-hidden
    className="flex items-center gap-x-[3px] text-[10px] text-muted-foreground"
  >
    <span className="mr-1">Less</span>
    {LEVEL_SHADES.map((shade) => (
      <span
        key={shade}
        className={cn("h-[11px] w-[11px] rounded-[3px]", shade)}
      />
    ))}
    <span className="ml-1">More</span>
  </div>
);
