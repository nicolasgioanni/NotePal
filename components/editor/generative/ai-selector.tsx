import { useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Command, CommandList } from "../ui/command";
import { readTextStream } from "@/lib/read-text-stream";
import { toast } from "sonner";
import { useEditor } from "novel";
import Markdown from "react-markdown";
import AISelectorCommands from "./ai-selector-commands";
import AICompletionCommands from "./ai-completion-command";
import { ArrowUp, Sparkles } from "lucide-react";
import { addAIHighlight } from "novel";
import { cn } from "@/lib/utils";
import {
  insertBelowSelection,
  readSelection,
  replaceRange,
  textBeforeCursor,
  type SelectionRequest,
} from "./selection";

interface AISelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AISelector({ onOpenChange }: AISelectorProps) {
  const { editor } = useEditor();
  const [inputValue, setInputValue] = useState("");

  const [completion, setCompletion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // The text the result rewrites (the sentences the selection is in), read
  // once and reused for follow-ups. Stays empty for "Continue writing",
  // which adds text and replaces nothing.
  const [selected, setSelected] = useState<SelectionRequest | null>(null);
  const [rewrites, setRewrites] = useState(true);
  // The highlighted command. Set by hand when the list changes: the menu
  // only picks a first row by itself when it opens.
  const [active, setActive] = useState("improve");

  if (!editor) {
    return null;
  }

  const hasCompletion = completion.length > 0;
  const instruction = inputValue.trim();

  const request = async (body: Record<string, unknown>) => {
    setIsLoading(true);
    setActive(body.before === undefined ? "insert" : "replace");
    try {
      await readTextStream("/api/generate", body, setCompletion);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "AI request failed.");
    } finally {
      setIsLoading(false);
    }
  };

  /** Runs a menu command, or a typed instruction (`option` "zap"). */
  const run = (option: string, command?: string) => {
    if (option === "continue") {
      setRewrites(false);
      return request({ option, prompt: textBeforeCursor(editor) });
    }
    // Changing a "Continue writing" result: there is no selection behind it.
    if (hasCompletion && !rewrites) {
      return request({ option, command, prompt: completion });
    }
    const target = selected ?? readSelection(editor);
    setSelected(target);
    const { range: _range, ...text } = target;
    return request({
      option,
      command,
      ...text,
      draft: completion || undefined,
    });
  };

  const submit = () => {
    if (!instruction) return;
    run("zap", instruction).then(() => setInputValue(""));
  };

  const close = () => {
    onOpenChange(false);
    editor.commands.focus();
  };

  return (
    <Command
      // The box takes instructions; it doesn't filter the commands below.
      shouldFilter={false}
      value={active}
      onValueChange={setActive}
      className="w-[360px] max-w-[90vw] rounded-lg"
    >
      {hasCompletion && (
        <div className="max-h-[320px] overflow-y-auto border-b px-3 py-2.5">
          <div className="chat-prose text-sm">
            <Markdown>{completion}</Markdown>
          </div>
        </div>
      )}
      {isLoading && (
        <div className="flex h-10 items-center px-3">
          <p className="ai-working text-sm">Writing</p>
        </div>
      )}
      {!isLoading && (
        <>
          <div
            className="flex items-center gap-2 border-b px-3"
            cmdk-input-wrapper=""
          >
            <Sparkles className="h-4 w-4 shrink-0 text-brand" />
            <CommandPrimitive.Input
              value={inputValue}
              onValueChange={setInputValue}
              autoFocus
              placeholder={
                hasCompletion ? "Ask for a change" : "Ask AI to edit this text"
              }
              onFocus={() => addAIHighlight(editor, "hsl(var(--brand) / 0.16)")}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") {
                  event.preventDefault();
                  close();
                } else if (event.key === "Enter" && instruction) {
                  // Send what was typed rather than pick a command.
                  event.preventDefault();
                  submit();
                }
              }}
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              aria-label="Send"
              disabled={!instruction}
              onClick={submit}
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition",
                instruction ? "hover:bg-brand/90" : "cursor-default opacity-35"
              )}
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
          {/* While an instruction is typed, Enter sends it: no command is
              offered that it could pick instead. */}
          {!instruction && (
            <CommandList>
              {hasCompletion ? (
                <AICompletionCommands
                  onReplace={
                    rewrites && selected
                      ? () => replaceRange(editor, completion, selected)
                      : undefined
                  }
                  onInsertBelow={() => insertBelowSelection(editor, completion)}
                  onDiscard={close}
                />
              ) : (
                <AISelectorCommands onSelect={(option) => run(option)} />
              )}
            </CommandList>
          )}
        </>
      )}
    </Command>
  );
}
