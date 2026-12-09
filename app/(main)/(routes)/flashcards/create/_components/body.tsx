"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { NoteSourcePicker, useNoteSource } from "../../../_components/note-source";
import { Button } from "@/components/ui/button";
import { GalleryHorizontalEnd, Sparkles } from "lucide-react";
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

const cardQuantityOptions = [
  { value: 0, label: "Auto", icon: Sparkles },
  { value: 5, label: "5 cards", icon: GalleryHorizontalEnd },
  { value: 10, label: "10 cards", icon: GalleryHorizontalEnd },
  { value: 15, label: "15 cards", icon: GalleryHorizontalEnd },
  { value: 20, label: "20 cards", icon: GalleryHorizontalEnd },
];

export const Body = () => {
  // One note, several, or a folder; ?note= or ?folder= in the URL preselects.
  const source = useNoteSource();
  const [tabValue, setTabValue] = useState("notes");
  // Starts at the user's default (Settings > NotePal AI) until they pick one.
  const { settings } = useSettings();
  const [chosenQuantity, setCardQuantity] =
    useState<(typeof cardQuantityOptions)[number]>();
  const cardQuantity =
    chosenQuantity ??
    cardQuantityOptions.find((option) => option.value === settings.flashcardCount);
  const [textareaValue, setTextareaValue] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  const handleSubmit = async () => {
    setIsGenerating(true);
    const payload =
      tabValue === "notes"
        ? { ...source.payload, cardQuantity: cardQuantity?.value }
        : {
            type: "custom",
            topic: textareaValue,
            cardQuantity: cardQuantity?.value,
          };

    const promise = fetch("/api/generate-flashcards", {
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
          throw new Error(body.error ?? "Failed to generate flashcards");
        }
        const data = await response.json();
        const deckId = data.deckId;
        router.push(`/flashcards/${deckId}`);
        return data as { shortened?: boolean };
      })
      .catch((error) => {
        console.error("Failed to generate flashcards", error);
        throw error;
      })
      .finally(() => {
        setIsGenerating(false);
      });

    toast.promise(promise, {
      loading: "Generating flashcards...",
      success: (data) =>
        data.shortened
          ? "Flashcards created. The notes were too long to use in full, so the longest ones were shortened."
          : "Flashcards created!",
      error: (error: Error) =>
        error.message || "Failed to create flashcards.",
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
      <div className="flex w-full flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="min-w-[140px] justify-start gap-x-2"
              disabled={isGenerating}
            >
              {cardQuantity?.icon && <cardQuantity.icon className="w-4 h-4" />}
              {cardQuantity?.label}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[200px]"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DropdownMenuLabel>
              Number of cards
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {cardQuantityOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  onSelect={() => setCardQuantity(option)}
                  className={cn(
                    "cursor-pointer",
                    cardQuantity?.value === option.value &&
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
