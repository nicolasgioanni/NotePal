"use client";
import { useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import {
  EditorRoot,
  EditorCommand,
  EditorCommandItem,
  EditorCommandEmpty,
  EditorContent,
  EditorInstance,
  EditorCommandList,
} from "novel";
import { ImageResizer, handleCommandNavigation } from "novel";
import { defaultExtensions } from "./extensions";
import { Separator } from "../ui/separator";
import { NodeSelector } from "./selectors/node-selector";
import { LinkSelector } from "./selectors/link-selector";

import { TextButtons } from "./selectors/text-buttons";
import { slashCommand, suggestionItems } from "./slash-command";
import { PageLink } from "./page-link/extension";
import { PageLinkMenu } from "./page-link/page-link-menu";
import GenerativeMenuSwitch from "./generative/generative-menu-switch";
import { Document } from "@/models/types";
import { updateDocumentContent } from "@/db/firebase/document";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { Skeleton } from "@/components/ui/skeleton";

const extensions = [...defaultExtensions, slashCommand, PageLink];

// Markdown shortcut shown next to each slash-menu block, as a hint.
const slashHints: Record<string, string> = {
  "Heading 1": "#",
  "Heading 2": "##",
  "Heading 3": "###",
  "Bullet List": "-",
  "Numbered List": "1.",
  "To-do List": "[]",
  Quote: ">",
  Code: "```",
};

const ToolbarDivider = () => (
  <Separator
    orientation="vertical"
    className="mx-0.5 h-4"
  />
);

interface EditorProps {
  initialData?: Document;
}

const Editor = ({ initialData }: EditorProps) => {
  const [saveStatus, setSaveStatus] = useState("Saved");
  const user = useCurrentUser();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [openNode, setOpenNode] = useState(false);
  const [openLink, setOpenLink] = useState(false);
  const [openAI, setOpenAI] = useState(false);

  const debouncedUpdates = useDebouncedCallback(
    async (editor: EditorInstance) => {
      if (!user || !initialData || !initialData.id) return;

      const markdown = editor.storage.markdown.getMarkdown();
      // Update the cached note right away, so reopening it before the save
      // finishes shows these edits rather than the previous version.
      queryClient.setQueryData<Document | null>(
        queryKeys.documents.detail(user.id, initialData.id),
        (note) => (note ? { ...note, markdown } : note)
      );

      await updateDocumentContent(initialData.id, markdown)
        .then(() => {
          setSaveStatus("Saved");
        })
        .catch((error) => {
          console.error("Error updating document content: ", error);
          setSaveStatus("Error");
        });
    },
    750,
    // Navigation is instant now, so save pending edits when leaving the note
    // instead of dropping them.
    { flushOnExit: true }
  );

  // A change saved from somewhere else (an AI edit accepted in the chat,
  // another tab) arrives through the note's listener. Show it, unless this
  // editor is being typed in or still has edits of its own to save.
  const editorRef = useRef<EditorInstance | null>(null);
  const markdown = initialData?.markdown;
  useEffect(() => {
    const editor = editorRef.current;
    if (
      !editor ||
      editor.isDestroyed ||
      markdown === undefined ||
      editor.isFocused ||
      debouncedUpdates.isPending() ||
      markdown === editor.storage.markdown.getMarkdown()
    ) {
      return;
    }
    editor.commands.setContent(markdown, false);
  }, [markdown, debouncedUpdates]);

  if (!initialData) {
    return (
      <div className="flex flex-col gap-y-4 py-6">
        <Skeleton className="h-5 w-full rounded" />
        <Skeleton className="h-5 w-5/6 rounded" />
        <Skeleton className="h-5 w-11/12 rounded" />
        <Skeleton className="h-5 w-2/3 rounded" />
      </div>
    );
  }

  if (error) {
    return <div>Something went wrong!</div>;
  }

  return (
    <div
      className="w-full"
      // Where the "Getting started" checklist points for the editor items.
      data-gs="editor"
    >
      <EditorRoot>
        <EditorContent
          immediatelyRender={false}
          // Notes in the trash can be read but not changed.
          editable={!initialData.deletedAt}
          initialContent={undefined}
          extensions={extensions}
          className="relative min-h-[500px] w-full sm:mb-[calc(20vh)]"
          editorProps={{
            handleDOMEvents: {
              keydown: (_view, event) => handleCommandNavigation(event),
            },

            attributes: {
              class: `prose dark:prose-invert focus:outline-none max-w-full`,
            },
          }}
          onUpdate={({ editor }) => {
            debouncedUpdates(editor);
            setSaveStatus("Unsaved");
          }}
          slotAfter={<ImageResizer />}
          onCreate={({ editor }) => {
            editorRef.current = editor;
            editor.commands.setContent(initialData.markdown);
          }}
        >
          <EditorCommand className="z-50 h-auto max-h-[340px] w-[280px] overflow-y-auto rounded-lg bg-popover p-1 shadow-popover transition-all">
            <EditorCommandEmpty className="px-2 py-1.5 text-sm text-muted-foreground">
              No results
            </EditorCommandEmpty>
            <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              Basic blocks
            </p>
            <EditorCommandList>
              {suggestionItems.map((item) => (
                <EditorCommandItem
                  value={item.title}
                  onCommand={(val) => item.command?.(val)}
                  title={item.description}
                  className="flex min-h-8 w-full cursor-pointer items-center gap-x-2.5 rounded-[5px] px-2 py-1 text-left text-sm hover:bg-accent data-[selected=true]:bg-accent"
                  key={item.title}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground">
                    {item.icon}
                  </span>
                  <span className="truncate">{item.title}</span>
                  <span className="ml-auto pl-2 text-xs text-muted-foreground/70">
                    {slashHints[item.title]}
                  </span>
                </EditorCommandItem>
              ))}
            </EditorCommandList>
          </EditorCommand>

          <PageLinkMenu currentNote={initialData} />

          <GenerativeMenuSwitch
            open={openAI}
            onOpenChange={setOpenAI}
          >
            <ToolbarDivider />
            <NodeSelector
              open={openNode}
              onOpenChange={setOpenNode}
            />
            <ToolbarDivider />
            <TextButtons />
            <LinkSelector
              open={openLink}
              onOpenChange={setOpenLink}
            />
          </GenerativeMenuSwitch>
        </EditorContent>
      </EditorRoot>
    </div>
  );
};

export default Editor;
