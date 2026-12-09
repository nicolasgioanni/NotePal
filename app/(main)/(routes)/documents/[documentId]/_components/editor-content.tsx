"use client";

import Editor from "@/components/editor/advanced-editor";
import { DocTitle } from "./doc-title";
import { Backlinks } from "./backlinks";
import { Document } from "@/models/types";
import { useSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";

interface EditorContentProps {
  initialData?: Document;
}

export function EditorContent({ initialData }: EditorContentProps) {
  // Page width and font come from the user's settings.
  const { settings } = useSettings();

  return (
    <div
      className={cn(
        "h-full w-full min-w-80 px-6 sm:px-12 md:px-24",
        settings.editorWidth === "full" ? "max-w-none" : "max-w-[900px]",
        settings.editorFont === "serif" && "font-serif",
        settings.editorFont === "mono" && "font-mono"
      )}
    >
      <DocTitle initialData={initialData} />
      {initialData?.id && <Backlinks noteId={initialData.id} />}
      {/* Remount when the note goes to or leaves the trash (read-only). */}
      <Editor
        key={initialData?.deletedAt ? "in-trash" : "editable"}
        initialData={initialData}
      />
    </div>
  );
}
