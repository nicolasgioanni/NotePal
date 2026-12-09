import { cn } from "@/lib/utils";

/**
 * The page's content column. Its hairline side borders line up from section
 * to section, so the whole page reads as one framed sheet.
 */
export function Frame({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="sm:px-6">
      <div
        className={cn("mx-auto w-full max-w-[1200px] sm:border-x", className)}
        {...props}
      >
        {children}
      </div>
    </div>
  );
}

/** Small tinted label above a section heading. */
export function Eyebrow({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      className={cn(
        "inline-flex h-6 items-center rounded-md border border-brand/20 bg-brand/10 px-2 text-xs font-medium text-brand",
        className
      )}
    >
      {children}
    </p>
  );
}

interface TwoToneProps {
  /** The part in full-strength text. */
  lead: string;
  /** The continuation, in gray. */
  rest: string;
}

/** Section heading whose first sentence is dark and the rest is gray. */
export function SectionHeading({
  lead,
  rest,
  as: Tag = "h2",
  className,
}: TwoToneProps & { as?: "h2" | "h3"; className?: string }) {
  return (
    <Tag
      className={cn(
        "text-balance font-semibold tracking-[-0.022em]",
        Tag === "h2"
          ? "text-[28px] leading-[1.15] sm:text-4xl sm:leading-[1.12]"
          : "text-[22px] leading-[1.25] sm:text-[26px]",
        className
      )}
    >
      {lead} <span className="text-muted-foreground">{rest}</span>
    </Tag>
  );
}
