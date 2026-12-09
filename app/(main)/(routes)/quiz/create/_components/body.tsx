"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Loader2, Hash } from "lucide-react";
import { useState } from "react";
import { NoteSourcePicker, useNoteSource } from "../../../_components/note-source";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSettings } from "@/hooks/use-settings";
import { ModelPicker } from "../../../ai/_components/model-picker";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { QUESTION_TYPES } from "@/lib/quiz";
import { QuestionType } from "@/models/types";
import { QUESTION_TYPE_ICONS } from "../../_components/question-type-badge";

const questionQuantityOptions = [
  { value: 0, label: "Auto", icon: Sparkles },
  { value: 5, label: "5 questions", icon: Hash },
  { value: 10, label: "10 questions", icon: Hash },
  { value: 15, label: "15 questions", icon: Hash },
  { value: 20, label: "20 questions", icon: Hash },
];

export const Body = () => {
  // One note, several, or a folder; ?note= or ?folder= in the URL preselects.
  const source = useNoteSource();
  const [tabValue, setTabValue] = useState("notes");
  // Starts at the user's default (Settings > NotePal AI) until they pick one.
  const { settings } = useSettings();
  const [chosenQuantity, setQuestionQuantity] =
    useState<(typeof questionQuantityOptions)[number]>();
  const questionQuantity =
    chosenQuantity ??
    questionQuantityOptions.find((option) => option.value === settings.questionCount);
  // Every type is on to begin with; at least one stays on.
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>(
    QUESTION_TYPES.map(({ type }) => type)
  );
  const [textareaValue, setTextareaValue] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  const toggleType = (type: QuestionType) =>
    setQuestionTypes((current) =>
      current.includes(type)
        ? current.length > 1
          ? current.filter((value) => value !== type)
          : current
        : [...current, type]
    );

  const handleSubmit = async () => {
    setIsGenerating(true);
    const options = {
      questionQuantity: questionQuantity?.value,
      questionTypes,
    };
    const payload =
      tabValue === "notes"
        ? { ...source.payload, ...options }
        : { type: "custom", topic: textareaValue, ...options };

    const promise = fetch("/api/generate-quiz", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        source.setIds([]);
        setTextareaValue("");
        if (!response.ok) {
          // Show the server's message (e.g. the usage limit) when it sends one.
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to generate quiz");
        }
        const data = await response.json();
        const quizId = data.quizId;
        router.push(`/quiz/${quizId}`);
        return data as { shortened?: boolean };
      })
      .catch((error) => {
        console.error("Failed to generate quiz", error);
        throw error;
      })
      .finally(() => {
        setIsGenerating(false);
      });

    toast.promise(promise, {
      loading: "Generating quiz...",
      success: (data) =>
        data.shortened
          ? "Quiz created. The notes were too long to use in full, so the longest ones were shortened."
          : "Quiz created!",
      error: (error: Error) => error.message || "Failed to create quiz.",
    });
  };

  return (
    <div className="mt-6 flex flex-col gap-y-4">
      <Tabs
        defaultValue={tabValue}
        onValueChange={setTabValue}
      >
        <TabsList>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="custom">Custom</TabsTrigger>
        </TabsList>
        <TabsContent
          className="mt-4"
          value="notes"
        >
          <NoteSourcePicker
            source={source}
            disabled={isGenerating}
          />
        </TabsContent>
        <TabsContent
          className="mt-4"
          value="custom"
        >
          <Textarea
            value={textareaValue}
            onChange={(e) => setTextareaValue(e.target.value)}
            className="h-24 w-full resize-none rounded-lg"
            placeholder="Type some topic. e.g. 'JavaScript'"
            disabled={isGenerating}
          />
        </TabsContent>
      </Tabs>
      <div className="flex flex-col gap-y-2">
        <div className="section-label">Question types</div>
        <div className="flex flex-wrap gap-1.5">
          {QUESTION_TYPES.map(({ type, label, description }) => {
            const Icon = QUESTION_TYPE_ICONS[type];
            const selected = questionTypes.includes(type);
            return (
              <button
                key={type}
                type="button"
                role="checkbox"
                aria-checked={selected}
                title={description}
                disabled={isGenerating}
                onClick={() => toggleType(type)}
                className={cn(
                  "flex h-8 items-center gap-x-1.5 rounded-md border border-input px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50",
                  selected &&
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
      <div className="flex w-full flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="min-w-[140px] justify-start gap-x-2"
              disabled={isGenerating}
            >
              {questionQuantity?.icon && (
                <questionQuantity.icon className="w-4 h-4" />
              )}
              {questionQuantity?.label}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[200px]"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DropdownMenuLabel>
              Number of questions
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {questionQuantityOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  onSelect={() => setQuestionQuantity(option)}
                  className={cn(
                    "cursor-pointer",
                    questionQuantity?.value === option.value &&
                      "bg-accent font-medium"
                  )}
                >
                  <option.icon className="mr-2 h-4 w-4 text-muted-foreground" />
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* The model that writes them: the same choice as in the chat. */}
        <ModelPicker
          variant="button"
          disabled={isGenerating}
        />
        <Button
          disabled={
            (source.notes.length === 0 && tabValue === "notes") ||
            (!textareaValue && tabValue === "custom") ||
            isGenerating
          }
          onClick={handleSubmit}
          className="gap-x-2"
        >
          {isGenerating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}

          <span>{isGenerating ? "Generating..." : "Generate"}</span>
        </Button>
      </div>
    </div>
  );
};
