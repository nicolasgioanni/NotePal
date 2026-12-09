import { CheckCircle2, CircleSlash2, XCircle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { AnswerGrade } from "@/models/types";

/** How each grade is named and coloured wherever a result is shown. */
export const GRADES: Record<
  AnswerGrade,
  { label: string; icon: LucideIcon; text: string; surface: string; bar: string }
> = {
  correct: {
    label: "Correct",
    icon: CheckCircle2,
    text: "text-emerald-600 dark:text-emerald-500",
    surface: "border-emerald-600/40 bg-emerald-500/10",
    bar: "bg-emerald-500",
  },
  partial: {
    label: "Partially correct",
    icon: CircleSlash2,
    text: "text-amber-600 dark:text-amber-500",
    surface: "border-amber-600/40 bg-amber-500/10",
    bar: "bg-amber-500",
  },
  incorrect: {
    label: "Incorrect",
    icon: XCircle,
    text: "text-destructive",
    surface: "border-destructive/40 bg-destructive/10",
    bar: "bg-destructive",
  },
};

interface GradeLabelProps {
  grade: AnswerGrade;
  /** Override the default label ("Correct", ...). */
  label?: string;
  className?: string;
}

export const GradeLabel = ({ grade, label, className }: GradeLabelProps) => {
  const { icon: Icon, text, label: defaultLabel } = GRADES[grade];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-x-1.5 text-sm font-medium",
        text,
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label ?? defaultLabel}
    </span>
  );
};
