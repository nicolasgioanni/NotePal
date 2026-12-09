"use client";

import { useState } from "react";
import { Check, ListChecks } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  startTour,
  useGettingStarted,
  useGettingStartedStore,
  useShowMe,
} from "@/hooks/use-getting-started";
import { GETTING_STARTED_ITEMS } from "@/lib/getting-started";
import { cn } from "@/lib/utils";

const TOTAL = GETTING_STARTED_ITEMS.length;

const ProgressBar = ({ done }: { done: number }) => (
  <div
    role="progressbar"
    aria-label="Getting started progress"
    aria-valuemin={0}
    aria-valuemax={TOTAL}
    aria-valuenow={done}
    className="h-1 w-full overflow-hidden rounded-full bg-foreground/10"
  >
    <div
      className="h-full rounded-full bg-brand transition-[width] duration-300 motion-reduce:transition-none"
      style={{ width: `${(done / TOTAL) * 100}%` }}
    />
  </div>
);

// Where the dots of the "all done" burst fly to, and their colours.
const BURST = [
  { x: -26, y: -16, color: "bg-brand" },
  { x: -10, y: -26, color: "bg-amber-400" },
  { x: 12, y: -24, color: "bg-emerald-400" },
  { x: 26, y: -10, color: "bg-violet-400" },
  { x: 22, y: 14, color: "bg-brand" },
  { x: -22, y: 12, color: "bg-emerald-400" },
];

/** Shown for a few seconds once the last item is ticked. */
const AllDone = () => (
  <div
    role="status"
    className="flex items-center gap-x-2.5 rounded-lg border bg-background px-3 py-2.5 shadow-card"
  >
    <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground duration-300 animate-in zoom-in-50 motion-reduce:animate-none">
      <Check className="h-3.5 w-3.5" strokeWidth={3} />
      <span aria-hidden className="gs-burst">
        {BURST.map(({ x, y, color }, index) => (
          <span
            key={index}
            className={color}
            style={
              { "--gs-x": `${x}px`, "--gs-y": `${y}px` } as React.CSSProperties
            }
          />
        ))}
      </span>
    </span>
    <div className="flex min-w-0 flex-col gap-y-0.5 text-xs">
      <span className="font-semibold text-foreground">All {TOTAL} done</span>
      <span className="text-muted-foreground">
        You can turn the list back on in Settings, under Preferences.
      </span>
    </div>
  </div>
);

interface GettingStartedCardProps {
  /** Which side of the card the list opens on. */
  side?: "right" | "top";
  className?: string;
}

/**
 * "Getting started" in the sidebar: a small card with the progress, which
 * opens the list of things to try. Each item has "Show me" (goes there and
 * points at the control), ticks itself when the user does it, and can be
 * ticked by hand. Renders nothing for users who don't have the list.
 */
export const GettingStartedCard = ({
  side = "right",
  className,
}: GettingStartedCardProps) => {
  const { state, update } = useGettingStarted();
  const celebrating = useGettingStartedStore((store) => store.celebrating);
  const showMe = useShowMe();
  const [open, setOpen] = useState(false);

  if (!state || state.dismissed) return null;
  if (celebrating) {
    return (
      <div className={className}>
        <AllDone />
      </div>
    );
  }

  const done = state.completed.length;

  return (
    <div className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            data-gs="checklist"
            className="flex w-full flex-col gap-y-2 rounded-lg border bg-background px-3 py-2.5 text-left shadow-card outline-none transition-colors hover:border-foreground/15 focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=open]:border-foreground/15"
          >
            <span className="flex w-full items-center gap-x-2 text-xs">
              <ListChecks className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="truncate font-semibold text-foreground">
                Getting started
              </span>
              <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
                {done} of {TOTAL}
              </span>
            </span>
            <ProgressBar done={done} />
          </button>
        </PopoverTrigger>
        <PopoverContent
          side={side}
          align={side === "right" ? "end" : "start"}
          sideOffset={8}
          collisionPadding={8}
          className="w-[368px] max-w-[calc(100vw-16px)] p-0"
        >
          <div className="flex flex-col gap-y-2.5 px-4 pb-3 pt-3.5">
            <div className="flex items-center gap-x-1">
              <div className="min-w-0">
                <p className="text-sm font-semibold">Getting started</p>
                <p className="text-xs text-muted-foreground">
                  {done} of {TOTAL} done
                </p>
              </div>
              <button
                onClick={() => {
                  setOpen(false);
                  startTour();
                }}
                className="ml-auto h-7 shrink-0 rounded-md px-2 text-xs text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07]"
              >
                Take the tour
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  update({ dismissed: true });
                }}
                title="Turn it back on in Settings, under Preferences"
                className="h-7 shrink-0 rounded-md px-2 text-xs text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07]"
              >
                Hide
              </button>
            </div>
            <ProgressBar done={done} />
          </div>
          <ul className="flex flex-col px-2 pb-2">
            {GETTING_STARTED_ITEMS.map(({ id, label }) => {
              const checked = state.completed.includes(id);
              return (
                <li
                  key={id}
                  className="group flex min-h-9 items-center gap-x-1 rounded-md pl-2 pr-1 hover:bg-foreground/[0.04]"
                >
                  <button
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={label}
                    onClick={() => update({ item: id, done: !checked })}
                    className="flex min-w-0 flex-1 items-center gap-x-2.5 py-1.5 text-left text-sm outline-none"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-foreground/30 transition-colors group-focus-within:border-foreground/60",
                        checked &&
                          "border-brand bg-brand text-brand-foreground",
                      )}
                    >
                      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span
                      className={cn(
                        "leading-snug",
                        checked && "text-muted-foreground line-through",
                      )}
                    >
                      {label}
                    </span>
                  </button>
                  {!checked && (
                    <button
                      onClick={() => {
                        setOpen(false);
                        showMe(id);
                      }}
                      className="h-7 shrink-0 rounded-md px-2 text-xs font-medium text-brand outline-none transition-colors hover:bg-brand/10 focus-visible:bg-brand/10"
                    >
                      Show me
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
};
