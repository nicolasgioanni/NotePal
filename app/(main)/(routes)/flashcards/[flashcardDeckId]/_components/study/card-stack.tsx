import { cn } from "@/lib/utils";

interface StackLayersProps {
  /** How many cards peek out from under the top one. */
  count: number;
  /** How far each one sticks out below the card above it, in px. */
  offset: number;
  className?: string;
}

/**
 * The cards peeking out behind the top card of a deck. Render it inside a
 * relatively positioned box, before the top card.
 */
export function StackLayers({ count, offset, className }: StackLayersProps) {
  return Array.from({ length: count }, (_, i) => {
    const depth = count - i;
    return (
      <span
        key={depth}
        aria-hidden
        className={cn(
          "absolute inset-0 origin-bottom border bg-card shadow-card dark:border-foreground/10",
          className
        )}
        style={{
          transform: `translateY(${depth * offset}px) scale(${1 - depth * 0.05})`,
        }}
      />
    );
  });
}
