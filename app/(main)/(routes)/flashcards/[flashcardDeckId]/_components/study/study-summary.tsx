import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { reportGettingStarted } from "@/hooks/use-getting-started";

interface StudySummaryProps {
  total: number;
  knownCount: number;
  learningCount: number;
  /** Cards not marked "got it": still learning plus skipped. */
  missedCount: number;
  onStudyMissed: () => void;
  onRestart: () => void;
  onExit: () => void;
}

/** The screen at the end of a round: the score and what to do next. */
export function StudySummary({
  total,
  knownCount,
  learningCount,
  missedCount,
  onStudyMissed,
  onRestart,
  onExit,
}: StudySummaryProps) {
  // Reaching this screen is what "study a deck to the end" means.
  useEffect(() => reportGettingStarted("study-deck"), []);

  const skippedCount = missedCount - learningCount;
  const allKnown = missedCount === 0;

  const parts = [
    { label: "Got it", count: knownCount, color: "bg-emerald-500" },
    { label: "Still learning", count: learningCount, color: "bg-amber-500" },
    { label: "Skipped", count: skippedCount, color: "bg-foreground/20" },
  ].filter((part) => part.count > 0);

  return (
    <div
      className="fc-pop flex w-full max-w-sm flex-col items-center text-center"
      style={{ viewTransitionName: "flashcard-deck" }}
    >
      <p className="section-label">
        {allKnown ? "Deck complete" : "Round complete"}
      </p>
      <h2 className="mt-2 text-[32px] font-bold leading-tight tracking-[-0.01em]">
        {allKnown && total > 1
          ? `You knew all ${total}`
          : `You knew ${knownCount} of ${total}`}
      </h2>

      <div className="mt-6 flex h-2 w-full gap-x-0.5 overflow-hidden rounded-full">
        {parts.map((part) => (
          <div
            key={part.label}
            className={part.color}
            style={{ flexGrow: part.count }}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {parts.map((part) => (
          <span
            key={part.label}
            className="flex items-center gap-x-1.5"
          >
            <span className={`h-2 w-2 rounded-full ${part.color}`} />
            {part.label}
            <span className="tabular-nums text-foreground">{part.count}</span>
          </span>
        ))}
      </div>

      <div className="mt-8 flex w-full flex-col gap-y-2">
        {!allKnown && (
          <Button
            autoFocus
            size="lg"
            onClick={onStudyMissed}
          >
            Study {missedCount} missed {missedCount === 1 ? "card" : "cards"}
          </Button>
        )}
        <Button
          autoFocus={allKnown}
          size="lg"
          variant={allKnown ? "default" : "outline"}
          onClick={allKnown ? onExit : onRestart}
        >
          {allKnown ? "Back to deck" : "Restart"}
        </Button>
        <Button
          size="lg"
          variant="ghost"
          onClick={allKnown ? onRestart : onExit}
        >
          {allKnown ? "Restart" : "Back to deck"}
        </Button>
      </div>
    </div>
  );
}
