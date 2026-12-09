import {
  CircleDot,
  ListChecks,
  MessageSquareText,
  TextCursorInput,
  ToggleLeft,
  type LucideIcon,
} from "lucide-react";
import { typeLabel } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { QuestionType } from "@/models/types";

export const QUESTION_TYPE_ICONS: Record<QuestionType, LucideIcon> = {
  multiple_choice: CircleDot,
  true_false: ToggleLeft,
  multiple_select: ListChecks,
  fill_blank: TextCursorInput,
  short_answer: MessageSquareText,
};

interface QuestionTypeBadgeProps {
  type: QuestionType;
  /** Shown after the label, e.g. how many questions have this type. */
  count?: number;
  className?: string;
}

/** Small gray chip naming a question type. */
export const QuestionTypeBadge = ({
  type,
  count,
  className,
}: QuestionTypeBadgeProps) => {
  const Icon = QUESTION_TYPE_ICONS[type];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-x-1.5 rounded-md bg-muted px-2 text-xs font-medium text-muted-foreground",
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {typeLabel(type)}
      {count !== undefined && (
        <span className="text-foreground/80">{count}</span>
      )}
    </span>
  );
};
