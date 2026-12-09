import { EditorBubble, useEditor } from "novel";
import { Fragment, useEffect, type ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { AISelector } from "./ai-selector";
import { removeAIHighlight } from "novel";
import { reportGettingStarted } from "@/hooks/use-getting-started";
import { cn } from "@/lib/utils";
import { toolbarButton } from "../selectors/toolbar";
import { wholeWordRange } from "./selection";

interface GenerativeMenuSwitchProps {
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
const GenerativeMenuSwitch = ({
  children,
  open,
  onOpenChange,
}: GenerativeMenuSwitchProps) => {
  const { editor } = useEditor();

  useEffect(() => {
    if (!open && editor) {
      removeAIHighlight(editor);
    }
  }, [open, editor]);

  if (!editor) return null;

  return (
    <EditorBubble
      tippyOptions={{
        placement: open ? "bottom-start" : "top",
        onHidden: () => {
          onOpenChange(false);
        },
      }}
      className={cn(
        "flex w-fit max-w-[90vw] overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-popover",
        !open && "items-center gap-0.5 p-1"
      )}
    >
      {open && (
        <AISelector
          open={open}
          onOpenChange={onOpenChange}
        />
      )}
      {!open && (
        <Fragment>
          <Button
            className={cn(toolbarButton, "gap-1.5 font-medium")}
            variant="ghost"
            onClick={() => {
              // The AI works on whole words: a selection that cuts a word
              // grows to take in the rest of it, so the highlight shows
              // exactly what will be rewritten.
              const { from, to } = editor.state.selection;
              const range = wholeWordRange(editor.state.doc, from, to);
              if (range.from !== from || range.to !== to) {
                editor.commands.setTextSelection(range);
              }
              reportGettingStarted("ask-ai");
              onOpenChange(true);
            }}
            size="sm"
          >
            <Sparkles className="h-4 w-4 text-brand" />
            Ask AI
          </Button>
          {children}
        </Fragment>
      )}
    </EditorBubble>
  );
};

export default GenerativeMenuSwitch;
