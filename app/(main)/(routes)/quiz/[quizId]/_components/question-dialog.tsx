"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useQuestionMutations } from "@/hooks/use-mutations";
import {
  BLANK,
  LIMITS,
  parseQuestion,
  QUESTION_TYPES,
  questionType,
} from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { Question, QuestionType } from "@/models/types";
import { QUESTION_TYPE_ICONS } from "../../_components/question-type-badge";

/** The form's state: one set of fields for every type, so switching type
 *  keeps what was typed. */
interface Draft {
  type: QuestionType;
  question: string;
  options: { text: string; correct: boolean }[];
  truth: "True" | "False";
  /** Fill in the blank: the answer. Short answer: the model answer. */
  answer: string;
  accepted: string[];
  explanation: string;
}

const emptyOptions = () =>
  [true, false, false, false].map((correct) => ({ text: "", correct }));

const toDraft = (question?: Question): Draft => {
  const type = question ? questionType(question) : "multiple_choice";
  const correct =
    type === "multiple_select" ? (question?.answers ?? []) : [question?.answer ?? ""];
  const typed = type === "fill_blank" || type === "short_answer";
  return {
    type,
    question: question?.question ?? "",
    options:
      question && (type === "multiple_choice" || type === "multiple_select")
        ? [
            ...correct.map((text) => ({ text, correct: true })),
            ...question.false_answers.map((text) => ({ text, correct: false })),
          ]
        : emptyOptions(),
    truth: type === "true_false" && question?.answer === "False" ? "False" : "True",
    answer: typed ? (question?.answer ?? "") : "",
    accepted: question?.accepted_answers ?? [],
    explanation: question?.explanation ?? "",
  };
};

/** The draft as a question of its type, ready for parseQuestion(). */
const fromDraft = (draft: Draft) => {
  const base = {
    type: draft.type,
    question: draft.question,
    explanation: draft.explanation,
  };
  const texts = (correct: boolean) =>
    draft.options
      .filter((option) => option.correct === correct)
      .map((option) => option.text);

  switch (draft.type) {
    case "multiple_choice":
      return { ...base, answer: texts(true)[0] ?? "", false_answers: texts(false) };
    case "multiple_select":
      return { ...base, answers: texts(true), false_answers: texts(false) };
    case "true_false":
      return { ...base, answer: draft.truth };
    case "fill_blank":
      return { ...base, answer: draft.answer, accepted_answers: draft.accepted };
    case "short_answer":
      return { ...base, answer: draft.answer };
  }
};

const PLACEHOLDERS: Record<QuestionType, string> = {
  multiple_choice: "e.g. Which organelle produces ATP?",
  true_false: "e.g. Plant cells have a cell wall.",
  multiple_select: "e.g. Which of these are found only in plant cells?",
  fill_blank: `e.g. The ${BLANK} is the powerhouse of the cell.`,
  short_answer: "e.g. Why are mitochondria called the powerhouse of the cell?",
};

interface QuestionDialogProps {
  quizId: string;
  /** The question to edit; leave out to add a new one. */
  question?: Question;
  /** The button that opens the dialog. */
  trigger: React.ReactNode;
}

/** Add or edit a question of any type. A drawer on small screens. */
export const QuestionDialog = ({
  quizId,
  question,
  trigger,
}: QuestionDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => toDraft(question));
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const { add, update, remove } = useQuestionMutations(quizId);

  const set = (changes: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const parsed = parseQuestion(fromDraft(draft));
  const multiple = draft.type === "multiple_select";

  const onOpenChange = (open: boolean) => {
    // Start from the saved question (or a blank form) every time.
    if (open) setDraft(toDraft(question));
    setIsOpen(open);
  };

  const setType = (type: QuestionType) => {
    // Multiple choice has one correct option: keep the first one marked.
    const first = draft.options.findIndex((option) => option.correct);
    set({
      type,
      ...(type === "multiple_choice" && {
        options: draft.options.map((option, index) => ({
          ...option,
          correct: index === Math.max(first, 0),
        })),
      }),
    });
  };

  const setOption = (index: number, text: string) =>
    set({
      options: draft.options.map((option, i) =>
        i === index ? { ...option, text } : option
      ),
    });

  const markCorrect = (index: number) =>
    set({
      options: draft.options.map((option, i) => ({
        ...option,
        correct: multiple
          ? i === index
            ? !option.correct
            : option.correct
          : i === index,
      })),
    });

  const save = () => {
    if (!parsed.question) return;
    if (question) update({ id: question.id, ...parsed.question });
    else add(parsed.question);
    setIsOpen(false);
  };

  const form = (
    <form
      className="flex flex-col gap-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="flex flex-col gap-y-1.5">
        <Label>Type</Label>
        <div
          role="radiogroup"
          aria-label="Question type"
          className="flex flex-wrap gap-1.5"
        >
          {QUESTION_TYPES.map(({ type, label, description }) => {
            const Icon = QUESTION_TYPE_ICONS[type];
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={draft.type === type}
                title={description}
                onClick={() => setType(type)}
                className={cn(
                  "flex h-8 items-center gap-x-1.5 rounded-md border border-input px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60",
                  draft.type === type &&
                    "border-brand bg-brand/10 font-medium text-foreground hover:bg-brand/10"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-y-1.5">
        <Label htmlFor="question">
          {draft.type === "true_false" ? "Statement" : "Question"}
        </Label>
        <Textarea
          id="question"
          placeholder={PLACEHOLDERS[draft.type]}
          className="min-h-[72px] resize-none"
          maxLength={LIMITS.question}
          value={draft.question}
          onChange={(event) => set({ question: event.target.value })}
        />
        {draft.type === "fill_blank" && (
          <p className="text-xs text-muted-foreground">
            Mark the missing part with a blank.{" "}
            <button
              type="button"
              className="font-medium text-brand hover:underline"
              onClick={() =>
                set({ question: `${draft.question}${draft.question && !draft.question.endsWith(" ") ? " " : ""}${BLANK}` })
              }
            >
              Insert blank
            </button>
          </p>
        )}
      </div>

      {(draft.type === "multiple_choice" || multiple) && (
        <div className="flex flex-col gap-y-1.5">
          <Label>Options</Label>
          <p className="text-xs text-muted-foreground">
            {multiple
              ? "Tick every correct option."
              : "Select the correct option."}
          </p>
          {draft.options.map((option, index) => (
            <div
              key={index}
              className="flex items-center gap-x-2"
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name="correct-option"
                aria-label={`Option ${index + 1} is correct`}
                checked={option.correct}
                onChange={() => markCorrect(index)}
                className="h-4 w-4 shrink-0 cursor-pointer accent-[hsl(var(--brand))]"
              />
              <Input
                aria-label={`Option ${index + 1}`}
                placeholder={option.correct ? "Correct answer" : "Wrong answer"}
                maxLength={LIMITS.option}
                value={option.text}
                onChange={(event) => setOption(index, event.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="hug"
                aria-label={`Remove option ${index + 1}`}
                className="h-7 w-7 shrink-0 text-muted-foreground"
                disabled={draft.options.length <= 2}
                onClick={() =>
                  set({ options: draft.options.filter((_, i) => i !== index) })
                }
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {draft.options.length < LIMITS.maxOptions && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-1 self-start px-2 text-muted-foreground"
              onClick={() =>
                set({ options: [...draft.options, { text: "", correct: false }] })
              }
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add option
            </Button>
          )}
        </div>
      )}

      {draft.type === "true_false" && (
        <div className="flex flex-col gap-y-1.5">
          <Label>Answer</Label>
          <div
            role="radiogroup"
            aria-label="Answer"
            className="grid grid-cols-2 gap-2"
          >
            {(["True", "False"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={draft.truth === value}
                onClick={() => set({ truth: value })}
                className={cn(
                  "h-9 rounded-md border border-input text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60",
                  draft.truth === value &&
                    "border-brand bg-brand/10 font-medium hover:bg-brand/10"
                )}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      )}

      {draft.type === "fill_blank" && (
        <div className="flex flex-col gap-y-1.5">
          <Label htmlFor="answer">Answer</Label>
          <Input
            id="answer"
            placeholder="e.g. mitochondrion"
            maxLength={LIMITS.blankAnswer}
            value={draft.answer}
            onChange={(event) => set({ answer: event.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Capitals, accents and punctuation are ignored when checking.
          </p>
          {draft.accepted.map((accepted, index) => (
            <div
              key={index}
              className="flex items-center gap-x-2"
            >
              <Input
                aria-label={`Also accept ${index + 1}`}
                placeholder="Another accepted answer, e.g. mitochondria"
                maxLength={LIMITS.blankAnswer}
                value={accepted}
                onChange={(event) =>
                  set({
                    accepted: draft.accepted.map((value, i) =>
                      i === index ? event.target.value : value
                    ),
                  })
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="hug"
                aria-label="Remove accepted answer"
                className="h-7 w-7 shrink-0 text-muted-foreground"
                onClick={() =>
                  set({ accepted: draft.accepted.filter((_, i) => i !== index) })
                }
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {draft.accepted.length < LIMITS.maxAccepted && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-1 self-start px-2 text-muted-foreground"
              onClick={() => set({ accepted: [...draft.accepted, ""] })}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Also accept
            </Button>
          )}
        </div>
      )}

      {draft.type === "short_answer" && (
        <div className="flex flex-col gap-y-1.5">
          <Label htmlFor="answer">Model answer</Label>
          <Textarea
            id="answer"
            placeholder="What a good answer says, in a sentence or two"
            className="min-h-[72px] resize-none"
            maxLength={LIMITS.modelAnswer}
            value={draft.answer}
            onChange={(event) => set({ answer: event.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            AI grades answers against this, so wording doesn&apos;t have to match.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-y-1.5">
        <Label htmlFor="explanation">
          Explanation{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="explanation"
          placeholder="Shown after the question is answered"
          className="min-h-[72px] resize-none"
          maxLength={LIMITS.explanation}
          value={draft.explanation}
          onChange={(event) => set({ explanation: event.target.value })}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {parsed.error && (
          <p className="mr-auto text-xs text-muted-foreground">{parsed.error}</p>
        )}
        {question && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
              remove(question.id);
              setIsOpen(false);
            }}
          >
            Delete
          </Button>
        )}
        <Button
          type="submit"
          disabled={!parsed.question}
        >
          {question ? "Save" : "Add question"}
        </Button>
      </div>
    </form>
  );

  const title = question ? "Edit question" : "New question";
  const description = question
    ? "Change the question, its type or its answers."
    : "Add a question of any type to this quiz.";

  if (!isDesktop) {
    return (
      <Drawer
        open={isOpen}
        onOpenChange={onOpenChange}
      >
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto px-4 pb-6">{form}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
};
