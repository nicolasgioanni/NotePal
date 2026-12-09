import {
  TiptapLink,
  UpdatedImage,
  TaskList,
  TaskItem,
  HorizontalRule,
  StarterKit,
  Placeholder,
  AIHighlight,
} from "novel";
import { Markdown } from "tiptap-markdown";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";

import { cx } from "class-variance-authority";

//TODO I am using cx here to get tailwind autocomplete working, idk if someone else can write a regex to just capture the class key in objects
const aiHighlight = AIHighlight;
//You can overwrite the placeholder with your own configuration
const placeholder = Placeholder;

const tiptapLink = TiptapLink.configure({
  HTMLAttributes: {
    class: cx(
      "text-muted-foreground underline decoration-muted-foreground/40 underline-offset-[3px] hover:text-foreground transition-colors cursor-pointer"
    ),
  },
});

// Only one "image" extension: UpdatedImage (adds width/height for the
// resizer). The upload variant was removed along with the unused upload API.
const updatedImage = UpdatedImage.configure({
  HTMLAttributes: {
    class: cx("rounded-md"),
  },
});

const taskList = TaskList.configure({
  HTMLAttributes: {
    class: cx("not-prose"),
  },
});
const taskItem = TaskItem.configure({
  HTMLAttributes: {
    class: cx("flex gap-2 items-start"),
  },
  nested: true,
});

const horizontalRule = HorizontalRule.configure({
  HTMLAttributes: {
    class: cx("my-3 border-t border-border"),
  },
});

const starterKit = StarterKit.configure({
  bulletList: {
    HTMLAttributes: {
      class: cx("list-disc list-outside"),
    },
  },
  orderedList: {
    HTMLAttributes: {
      class: cx("list-decimal list-outside"),
    },
  },
  listItem: {
    HTMLAttributes: {
      class: cx("leading-normal"),
    },
  },
  blockquote: {
    HTMLAttributes: {
      class: cx("border-l-[3px] border-foreground"),
    },
  },
  codeBlock: {
    HTMLAttributes: {
      class: cx(
        "rounded-lg bg-sidebar text-foreground px-5 py-4 font-mono text-sm"
      ),
    },
  },
  code: {
    HTMLAttributes: {
      class: cx("rounded bg-muted px-1.5 py-0.5 font-mono text-[85%] font-normal text-[#EB5757]"),
      spellcheck: "false",
    },
  },
  horizontalRule: false,
  dropcursor: {
    color: "rgba(35, 131, 226, 0.4)",
    width: 4,
  },
  gapcursor: false,
});

// novel 1.x no longer bundles a Markdown serializer. Notes are stored as
// Markdown, so the editor needs it to load (setContent) and save (getMarkdown).
const markdown = Markdown.configure({
  html: false,
  transformCopiedText: true,
  transformPastedText: true,
});

// Tables, so that imported Word and Markdown tables survive. Notes are saved
// as Markdown, where a table cell is a single line: cells are limited to one
// paragraph, otherwise the serializer couldn't write the table back out.
const table = [
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader.extend({ content: "paragraph" }),
  TableCell.extend({ content: "paragraph" }),
];

export const defaultExtensions = [
  starterKit,
  placeholder,
  tiptapLink,
  updatedImage,
  taskList,
  taskItem,
  horizontalRule,
  aiHighlight,
  ...table,
  markdown,
];
