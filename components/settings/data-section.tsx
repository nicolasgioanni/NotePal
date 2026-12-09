"use client";

import { Download, File, Folder, WandSparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  useAllDocuments,
  useAllFlashcardDecks,
  useAllFolders,
  useAllQuizzes,
} from "@/hooks/use-live-data";
import { buildExport, downloadBlob } from "@/lib/export";
import { SectionTitle, SettingRow } from "./setting-row";

export function DataSection() {
  const documents = useAllDocuments();
  const folders = useAllFolders();
  const flashcardDecks = useAllFlashcardDecks();
  const quizzes = useAllQuizzes();

  const isLoading =
    documents.isLoading ||
    folders.isLoading ||
    flashcardDecks.isLoading ||
    quizzes.isLoading;

  const counts = [
    { label: "Notes", count: documents.documents.length, icon: File },
    { label: "Folders", count: folders.folders.length, icon: Folder },
    {
      label: "Flashcard decks",
      count: flashcardDecks.flashcardDecks.length,
      icon: Zap,
    },
    { label: "Quizzes", count: quizzes.quizzes.length, icon: WandSparkles },
  ];
  const isEmpty = counts.every(({ label, count }) => label === "Folders" || !count);

  const onExport = () => {
    try {
      const zip = buildExport({
        documents: documents.documents,
        folders: folders.folders,
        flashcardDecks: flashcardDecks.flashcardDecks,
        quizzes: quizzes.quizzes,
      });
      const date = new Date().toISOString().slice(0, 10);
      downloadBlob(zip, `notepal-export-${date}.zip`);
      toast.success("Export downloaded.");
    } catch (error) {
      console.error("Export failed.", error);
      toast.error("Couldn't export your data.");
    }
  };

  return (
    <div>
      <SectionTitle>In your workspace</SectionTitle>
      <dl className="grid grid-cols-2 gap-3 pb-8 sm:grid-cols-4">
        {counts.map(({ label, count, icon: Icon }) => (
          <div
            key={label}
            className="rounded-lg border px-3.5 py-3"
          >
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Icon className="h-3.5 w-3.5" />
              {label}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {isLoading ? "–" : count}
            </dd>
          </div>
        ))}
      </dl>

      <SectionTitle>Export</SectionTitle>
      <SettingRow
        title="Export all content"
        description="Download a .zip with every note as a Markdown file, in its folders, plus your flashcard decks and quizzes."
      >
        <Button
          variant="outline"
          size="sm"
          className="gap-x-2"
          disabled={isLoading || isEmpty}
          onClick={onExport}
        >
          <Download className="h-4 w-4" />
          Export
        </Button>
      </SettingRow>
    </div>
  );
}
