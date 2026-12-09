"use client";

import { Quiz } from "@/models/types";

import { QuestionList } from "./questions-list";
import { AddQuestionButton } from "./add-question-button";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import useLocalStorage from "@/hooks/use-local-storage";
import { Button } from "@/components/ui/button";
import { QuestionDialog } from "./question-dialog";
import { StartQuizOptions } from "./start-quiz-options";
import { QuizStats } from "./quiz-stats";
import { useQuizResults } from "@/hooks/use-live-data";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttemptHistory } from "../../_components/attempt-history";

interface QuizBodyProps {
  initialData?: Quiz;
}

export const QuizBody = ({ initialData }: QuizBodyProps) => {
  const { results } = useQuizResults(initialData?.id ?? "");
  const router = useRouter();
  // The tab lives in the URL, so "back" from an attempt returns to the list.
  const tab = useSearchParams().get("tab") === "attempts" ? "attempts" : "questions";
  const [showAnswers, setShowAnswers] = useLocalStorage(
    "quiz:show-answers",
    false
  );

  if (!initialData?.id)
    return (
      <div className="h-2/3 flex justify-center items-center min-h-96">
        <Loader2 className="h-6 w-6 shrink-0 animate-spin text-muted-foreground" />
      </div>
    );

  if (initialData.questions.length === 0)
    return (
      <div className="flex h-2/3 min-h-[420px] flex-col items-center justify-center gap-y-8">
        <div className="relative mt-16 aspect-video w-1/3 max-w-[260px]">
          <div className="absolute inset-auto size-full origin-bottom-left -rotate-12 rounded-xl border bg-background shadow-card" />
          <div className="absolute inset-auto size-full origin-bottom-right rotate-12 rounded-xl border bg-background shadow-card" />
          <div className="absolute inset-auto size-full rounded-xl border bg-background shadow-card">
            <div className="size-full p-4 sm:p-5 md:p-6 lg:p-8">
              <div className="flex flex-col size-full gap-y-2 sm:gap-y-3 md:gap-y-4">
                <div className="h-[8%] w-5/6 bg-muted rounded-full" />
                <div className="h-[8%] w-1/2 bg-muted rounded-full" />
                <div className="h-[8%] w-2/3 bg-muted rounded-full" />
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-y-2 text-center">
          <h1 className="text-lg font-semibold">
            Quiz does not contain any questions
          </h1>
          <p className="text-sm text-muted-foreground">
            Looks like this quiz is empty, <br />
            click on the button to add the first one.
          </p>
          <div className="flex justify-center mt-2">
            <QuestionDialog
              quizId={initialData.id}
              trigger={<Button>Add question</Button>}
            />
          </div>
        </div>
      </div>
    );

  return (
    <div className="mt-3 flex flex-col gap-y-8">
      <QuizStats
        quiz={initialData}
        results={results}
      />

      <StartQuizOptions
        initialData={initialData}
        lastResult={results[0]}
      />

      <Tabs
        value={tab}
        onValueChange={(value) =>
          router.replace(
            `/quiz/${initialData.id}${value === "attempts" ? "?tab=attempts" : ""}`,
            { scroll: false }
          )
        }
      >
        <TabsList className="-ml-1">
          <TabsTrigger value="questions">Questions</TabsTrigger>
          <TabsTrigger value="attempts">
            Attempts
            {results.length > 0 && (
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                {results.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="questions"
          className="flex flex-col gap-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-baseline gap-x-2 text-sm font-semibold">
              Questions
              <span className="text-xs font-normal text-muted-foreground">
                {initialData.questions.length}
              </span>
            </h2>
            <div className="flex items-center gap-x-1">
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={showAnswers}
                onClick={() => setShowAnswers(!showAnswers)}
                className="h-7 gap-x-1.5 px-2 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground"
              >
                {showAnswers ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                {showAnswers ? "Hide answers" : "Show answers"}
              </Button>
              <AddQuestionButton quizId={initialData.id} />
            </div>
          </div>
          <QuestionList
            initialData={initialData}
            showAnswers={showAnswers}
          />
        </TabsContent>

        <TabsContent value="attempts">
          {results.length > 0 ? (
            <AttemptHistory
              quizId={initialData.id}
              results={results}
            />
          ) : (
            <div className="rounded-lg border border-dashed px-4 py-10 text-center">
              <h2 className="text-sm font-semibold">No attempts yet</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Take the quiz and every attempt will be kept here to review.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
