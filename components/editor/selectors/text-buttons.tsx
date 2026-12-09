import { cn } from "@/lib/utils";
import { useEditor, EditorBubbleItem } from "novel";
import {
  BoldIcon,
  ItalicIcon,
  StrikethroughIcon,
  CodeIcon,
} from "lucide-react";
import type { SelectorItem } from "./node-selector";
import { Button } from "../ui/button";
import { toolbarIconButton } from "./toolbar";

const labels: Record<string, string> = {
  bold: "Bold",
  italic: "Italic",
  strike: "Strikethrough",
  code: "Code",
};

export const TextButtons = () => {
  const { editor } = useEditor();
  if (!editor) return null;
  const items: SelectorItem[] = [
    {
      name: "bold",
      isActive: (editor) => editor?.isActive("bold") || false,
      command: (editor) => editor?.chain().focus().toggleBold().run(),
      icon: BoldIcon,
    },
    {
      name: "italic",
      isActive: (editor) => editor?.isActive("italic") || false,
      command: (editor) => editor?.chain().focus().toggleItalic().run(),
      icon: ItalicIcon,
    },
    {
      name: "strike",
      isActive: (editor) => editor?.isActive("strike") || false,
      command: (editor) => editor?.chain().focus().toggleStrike().run(),
      icon: StrikethroughIcon,
    },
    {
      name: "code",
      isActive: (editor) => editor?.isActive("code") || false,
      command: (editor) => editor?.chain().focus().toggleCode().run(),
      icon: CodeIcon,
    },
  ];
  return (
    <div className="flex items-center gap-0.5">
      {items.map((item, index) => (
        <EditorBubbleItem
          key={index}
          onSelect={() => {
            item.command(editor);
          }}
        >
          <Button
            size="sm"
            variant="ghost"
            aria-label={labels[item.name]}
            title={labels[item.name]}
            aria-pressed={item.isActive(editor)}
            className={cn(
              toolbarIconButton,
              item.isActive(editor) && "bg-accent text-brand hover:text-brand"
            )}
          >
            <item.icon className="h-4 w-4" />
          </Button>
        </EditorBubbleItem>
      ))}
    </div>
  );
};
