import { cn } from "@/lib/utils";
import { useEditor } from "novel";
import { Check, Link, Trash } from "lucide-react";
import {
  useEffect,
  useRef,
} from "react";
import { Popover, PopoverTrigger } from "@radix-ui/react-popover";
import { Button } from "../ui/button";
import { PopoverContent } from "../ui/popover";
import { toolbarIconButton } from "./toolbar";

export function isValidUrl(url: string) {
  try {
    new URL(url);
    return true;
  } catch (e) {
    return false;
  }
}
export function getUrlFromString(str: string) {
  if (isValidUrl(str)) return str;
  try {
    if (str.includes(".") && !str.includes(" ")) {
      return new URL(`https://${str}`).toString();
    }
  } catch (e) {
    return null;
  }
}
interface LinkSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const LinkSelector = ({ open, onOpenChange }: LinkSelectorProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const { editor } = useEditor();

  // Autofocus on input by default
  useEffect(() => {
    inputRef.current && inputRef.current?.focus();
  });
  if (!editor) return null;

  return (
    <Popover
      modal={true}
      open={open}
      onOpenChange={onOpenChange}
    >
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Link"
          title="Link"
          className={cn(
            toolbarIconButton,
            editor.isActive("link") && "bg-accent text-brand hover:text-brand"
          )}
        >
          <Link className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 p-1"
        sideOffset={8}
      >
        <form
          onSubmit={(e) => {
            const target = e.currentTarget as HTMLFormElement;
            e.preventDefault();
            const input = target[0] as HTMLInputElement;
            const url = getUrlFromString(input.value);
            url && editor.chain().focus().setLink({ href: url }).run();
          }}
          className="flex items-center gap-1"
        >
          <input
            ref={inputRef}
            type="text"
            placeholder="Paste a link"
            className="min-w-0 flex-1 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-muted-foreground"
            defaultValue={editor.getAttributes("link").href || ""}
          />
          {editor.getAttributes("link").href ? (
            <Button
              size="icon"
              type="button"
              variant="ghost"
              aria-label="Remove link"
              title="Remove link"
              className="h-7 w-7 shrink-0 rounded-[5px] text-muted-foreground hover:text-destructive"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
              }}
            >
              <Trash className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="icon"
              aria-label="Add link"
              title="Add link"
              className="h-7 w-7 shrink-0 rounded-[5px]"
            >
              <Check className="h-4 w-4" />
            </Button>
          )}
        </form>
      </PopoverContent>
    </Popover>
  );
};
