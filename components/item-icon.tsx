import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ItemIconProps {
  /** The item's emoji, if it has one. */
  icon?: string | null;
  /** Shown when the item has no icon of its own. */
  fallback: LucideIcon;
  /** Width and height in px (the emoji is drawn slightly smaller to fit). */
  size?: number;
  className?: string;
}

/**
 * An item's icon wherever it's listed: its emoji, or the default icon for
 * its type. The only place that knows how an `icon` value is drawn.
 */
export const ItemIcon = ({
  icon,
  fallback: Fallback,
  size = 18,
  className,
}: ItemIconProps) => {
  if (!icon) {
    return (
      <Fallback
        aria-hidden
        style={{ width: size, height: size }}
        className={cn("shrink-0 text-muted-foreground", className)}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={icon}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.85) }}
      className={cn("emoji shrink-0 text-foreground", className)}
    >
      {icon}
    </span>
  );
};
