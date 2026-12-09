"use client";

import { useImperativeHandle, useState, type Ref } from "react";
import {
  EditorContent,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  mergeAttributes,
  useEditor,
  type Editor,
  type NodeViewProps,
} from "@tiptap/react";
import CharacterCount from "@tiptap/extension-character-count";
import Document from "@tiptap/extension-document";
import HardBreak from "@tiptap/extension-hard-break";
import History from "@tiptap/extension-history";
import Paragraph from "@tiptap/extension-paragraph";
import Placeholder from "@tiptap/extension-placeholder";
import Text from "@tiptap/extension-text";
import { ArrowUp, File, Square } from "lucide-react";
import { openSettings } from "@/components/settings/sections";
import { createSkillFrom } from "@/hooks/use-skill-draft";
import { MAX_ATTACHMENTS, MAX_MESSAGE_CHARS } from "@/lib/ai-chat/protocol";
import { cn } from "@/lib/utils";
import type { MessageSkill } from "@/lib/skills";
import type { ChatSource } from "@/models/types";
import { EditModePicker } from "./edit-mode-picker";
import { MentionMenu } from "./mention-menu";
import { ModelPicker } from "./model-picker";
import { NotePicker } from "./note-picker";
import {
  CommandToken,
  commandIn,
  insertCommand,
  matchCommands,
  saveAsSkillRow,
  slashAt,
  textWithout,
  typedCommand,
  useSlashCommands,
  type SlashCommand,
} from "./slash-commands";
import { SlashMenu } from "./slash-menu";
import { sourceIcons, useWorkspaceList } from "./source-chip";

export type ComposerHandle = {
  /** Puts a prompt in the box, optionally asking which note it's about. */
  fill: (text: string, options?: { pickNote?: boolean }) => void;
  /** Puts the caret at the end of the box. */
  focus: () => void;
};

interface ComposerProps {
  /** `skill` is the skill the message was sent with, if any. */
  onSend: (
    content: string,
    attachments: ChatSource[],
    skill?: MessageSkill
  ) => void;
  /** An answer is being written: the send button becomes a stop button. */
  isStreaming?: boolean;
  onStop?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  /** A note every message in this chat is about, shown beside the "+". */
  context?: ChatSource;
  ref?: Ref<ComposerHandle>;
}

/** A referenced item inside the message box, drawn as a chip in the text. */
const ReferenceChip = ({ node }: NodeViewProps) => {
  const Icon = sourceIcons[node.attrs.type as ChatSource["type"]];
  return (
    <NodeViewWrapper
      as="span"
      className="mx-px inline-flex max-w-[240px] items-center gap-1 rounded-md bg-muted px-1.5 align-middle text-[13px] font-medium leading-[22px]"
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{node.attrs.title}</span>
    </NodeViewWrapper>
  );
};

/**
 * The inline node behind a chip: one unit to the caret (Backspace removes
 * it whole), which reads as "@Title" when the message is turned into text.
 */
const Reference = Node.create({
  name: "reference",
  group: "inline",
  inline: true,
  atom: true,
  selectable: false,
  addAttributes: () => ({
    type: { default: "document" },
    id: { default: "" },
    title: { default: "" },
  }),
  parseHTML: () => [{ tag: "span[data-reference]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "span",
    mergeAttributes({ "data-reference": "" }, HTMLAttributes),
  ],
  renderText: ({ node }) => `@${node.attrs.title}`,
  addNodeView: () => ReactNodeViewRenderer(ReferenceChip),
});

const sameItem = (a: ChatSource, b: ChatSource) =>
  a.type === b.type && a.id === b.id;

/** The items referenced in the message, each once, in order. */
const referencesIn = (editor: Editor) => {
  const found: ChatSource[] = [];
  editor.state.doc.descendants((node) => {
    if (node.type.name !== "reference") return;
    const item = node.attrs as ChatSource;
    if (!found.some((other) => sameItem(other, item))) {
      found.push({ type: item.type, id: item.id, title: item.title });
    }
  });
  return found;
};

/** The "@word" being typed just before the caret, if there is one. */
const mentionAt = (editor: Editor) => {
  const { $from, empty } = editor.state.selection;
  if (!empty) return null;
  // Chips count as a character that can't be part of the word.
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "￼");
  const found = before.match(/(?:^|\s)@([^@\n￼]{0,40})$/);
  return found
    ? { from: $from.pos - found[1].length - 1, to: $from.pos, query: found[1] }
    : null;
};

/**
 * The message box: grows with its text, Enter sends and Shift+Enter adds a
 * line. Typing "@" opens a menu of notes, decks and quizzes, and "+" lists
 * notes; either way the item lands in the text as a chip and is attached to
 * the message for the assistant to read. Typing "/" opens the menu of the
 * user's skills (see slash-commands.tsx).
 */
export const Composer = ({
  onSend,
  isStreaming = false,
  onStop,
  placeholder = "Ask NotePal AI",
  autoFocus,
  context,
  ref,
}: ComposerProps) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  // Mirrors of the editor's state that the UI around it is drawn from.
  const [hasText, setHasText] = useState(false);
  const [attachments, setAttachments] = useState<ChatSource[]>([]);
  const [mention, setMention] = useState<ReturnType<typeof mentionAt>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // Where a menu closed with Escape began, so it stays closed for that "@".
  const [dismissedAt, setDismissedAt] = useState(-1);
  const workspace = useWorkspaceList();
  // The same for "/": the word being typed, and the chip once one is picked.
  const [slash, setSlash] = useState<ReturnType<typeof slashAt>>(null);
  const [command, setCommand] = useState<MessageSkill | null>(null);
  const loadedSkills = useSlashCommands();
  const commands = loadedSkills ?? [];

  const sync = (current: Editor) => {
    setHasText(!!current.getText().trim());
    setAttachments(referencesIn(current));
    const typingMention = mentionAt(current);
    const typingSlash = slashAt(current);
    setMention(typingMention);
    setSlash(typingSlash);
    setCommand(commandIn(current));
    setActiveIndex(0);
    // An "@" or "/" typed afresh opens its menu again.
    if (!typingMention && !typingSlash) setDismissedAt(-1);
  };

  const editor = useEditor({
    // Rendered in the browser only: there is nothing to show before then.
    immediatelyRender: false,
    extensions: [
      Document,
      Paragraph,
      Text,
      HardBreak,
      History,
      Reference,
      CommandToken,
      Placeholder.configure({ placeholder }),
      CharacterCount.configure({ limit: MAX_MESSAGE_CHARS }),
    ],
    autofocus: autoFocus ? "end" : false,
    editorProps: {
      attributes: {
        class: "chat-input",
        role: "textbox",
        "aria-label": "Message",
        "aria-multiline": "true",
        // Ask for the browser's spelling underlines and suggestions.
        spellcheck: "true",
        autocorrect: "on",
        autocapitalize: "sentences",
      },
    },
    onUpdate: ({ editor }) => sync(editor),
    onSelectionUpdate: ({ editor }) => {
      setMention(mentionAt(editor));
      setSlash(slashAt(editor));
    },
    onBlur: () => {
      setMention(null);
      setSlash(null);
    },
  });

  useImperativeHandle(ref, () => ({
    fill: (text, options) => {
      editor?.commands.setContent(text ? `<p>${text}</p>` : "", true);
      if (options?.pickNote) setPickerOpen(true);
      else editor?.commands.focus("end");
    },
    focus: () => editor?.commands.focus("end"),
  }));

  const matches =
    mention && mention.from !== dismissedAt
      ? workspace
          .filter((item) =>
            item.title.toLowerCase().includes(mention.query.toLowerCase())
          )
          .slice(0, 8)
      : [];
  // The skills the "/word" matches, then the row that saves the message as
  // a skill. Nothing is shown when nothing matches, so a "/" that isn't
  // meant as a command doesn't open a menu.
  const slashShown = slash && slash.from !== dismissedAt ? slash : null;
  const found = slashShown ? matchCommands(commands, slashShown.query) : [];
  const slashItems =
    found.length > 0 && editor
      ? [...found, ...(textWithout(editor, slash) ? [saveAsSkillRow] : [])]
      : [];
  // With no skills yet, a bare "/" still opens the menu, to say so and to
  // offer its "+". It has no rows, so Enter sends the message as usual.
  const noSkills =
    !!slashShown && slashShown.query === "" && loadedSkills?.length === 0;
  const menuOpen = matches.length > 0 || slashItems.length > 0;
  const menuSize = matches.length || slashItems.length;
  // A command can be sent with nothing typed after it.
  const canSend = (hasText || !!command) && !isStreaming;

  /** The chip for an item, followed by a space to keep typing after it. */
  const chip = (item: ChatSource) => [
    { type: "reference", attrs: item },
    { type: "text", text: " " },
  ];

  /** Whether one more item fits (an item already there always does). */
  const fits = (item: ChatSource) =>
    attachments.length < MAX_ATTACHMENTS ||
    attachments.some((other) => sameItem(other, item));

  /** Replaces the "@word" with the item's chip. */
  const pickMention = (item: ChatSource) => {
    if (!editor || !mention) return;
    editor
      .chain()
      .focus()
      .insertContentAt(
        { from: mention.from, to: mention.to },
        // Over the limit, the name stays as plain text.
        fits(item) ? chip(item) : `@${item.title} `
      )
      .run();
  };

  /** From the "+" menu: adds a note's chip at the caret, or takes it out. */
  const toggleNote = (note: ChatSource) => {
    if (!editor) return;
    if (!attachments.some((other) => sameItem(other, note))) {
      if (fits(note)) editor.chain().focus().insertContent(chip(note)).run();
      return;
    }
    const { tr, doc } = editor.state;
    const positions: number[] = [];
    doc.descendants((node, position) => {
      if (node.type.name === "reference" && sameItem(node.attrs as ChatSource, note)) {
        positions.push(position);
      }
    });
    // Last first, so earlier positions stay valid.
    positions.reverse().forEach((position) => tr.delete(position, position + 1));
    editor.view.dispatch(tr);
  };

  /** Runs a row of the slash menu, taking the typed "/word" out. */
  const pickCommand = (picked: SlashCommand) => {
    if (!editor) return;
    if (picked.kind === "skill") {
      return insertCommand(editor, { id: picked.id, name: picked.name }, slash);
    }
    const rest = textWithout(editor, slash);
    if (slash) editor.chain().focus().deleteRange(slash).run();
    createSkillFrom(rest);
  };

  /** The buttons at the top of the slash menu: the "/word" is taken out. */
  const leaveMenu = (then: () => void) => {
    if (editor && slash) editor.chain().deleteRange(slash).run();
    then();
  };

  const submit = () => {
    if (!editor || !canSend) return;
    const text = editor.getText({ blockSeparator: "\n" }).trim();
    // A skill typed out in full, without picking it from the menu.
    const typed = command ? null : typedCommand(text);
    const named = typed && commands.find(({ name }) => name === typed.name);
    if (named) {
      onSend(typed.rest.trim(), attachments, { id: named.id, name: named.name });
    } else {
      onSend(text, attachments, command ?? undefined);
    }
    editor.commands.clearContent(true);
  };

  // Runs before the editor sees the key, with this render's state at hand.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };

    if (menuOpen) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) {
        handled();
        setActiveIndex((activeIndex + step + menuSize) % menuSize);
      } else if (event.key === "Enter" || event.key === "Tab") {
        handled();
        if (matches.length) pickMention(matches[activeIndex] ?? matches[0]);
        else pickCommand(slashItems[activeIndex] ?? slashItems[0]);
      } else if (event.key === "Escape") {
        handled();
        setDismissedAt((matches.length ? mention : slash)!.from);
      }
      return;
    }
    if (noSkills && event.key === "Escape") {
      handled();
      setDismissedAt(slash!.from);
      return;
    }
    if (event.key === "Enter" && !event.shiftKey) {
      handled();
      submit();
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      // Clicking the padding around the text focuses the text.
      onClick={(event) => {
        if (event.target === event.currentTarget) editor?.commands.focus();
      }}
      // A container, so the edit mode menu can drop its label in a narrow box.
      className="relative flex w-full cursor-text flex-col gap-1 rounded-[20px] border bg-background p-2 shadow-card [container-type:inline-size] dark:bg-card"
    >
      {(slashItems.length > 0 || noSkills) && (
        <SlashMenu
          items={slashItems}
          activeIndex={activeIndex}
          onHover={setActiveIndex}
          onPick={pickCommand}
          onCreate={() => leaveMenu(createSkillFrom)}
          onLibrary={() => leaveMenu(() => openSettings("skills"))}
        />
      )}
      {matches.length > 0 && (
        <MentionMenu
          items={matches}
          activeIndex={activeIndex}
          onHover={setActiveIndex}
          onPick={pickMention}
        />
      )}
      <EditorContent
        editor={editor}
        onKeyDownCapture={onKeyDown}
        // Holds the box's height (one line of text) until the editor has
        // mounted, so the page around it doesn't shift when it does.
        className="max-h-60 min-h-[43px] overflow-y-auto px-2.5 pt-2"
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <NotePicker
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            selected={attachments}
            onToggle={toggleNote}
            onClosed={() => editor?.commands.focus()}
          />
          <EditModePicker onClosed={() => editor?.commands.focus()} />
          {context && (
            <span
              title={`Answers use the note “${context.title}”`}
              className="flex h-7 min-w-0 cursor-default items-center gap-1 rounded-full border px-2 text-[13px] font-medium text-muted-foreground"
            >
              <File className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{context.title}</span>
            </span>
          )}
        </div>
        <div className="flex min-w-0 shrink-0 items-center gap-1">
          <ModelPicker onClosed={() => editor?.commands.focus()} />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop answering"
              title="Stop"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85"
            >
              <Square className="h-3 w-3 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition",
                canSend ? "hover:bg-brand/90" : "cursor-default opacity-35"
              )}
            >
              <ArrowUp className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </div>
    </form>
  );
};
