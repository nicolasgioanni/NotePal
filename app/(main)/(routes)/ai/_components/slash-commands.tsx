"use client";

import {
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  mergeAttributes,
  type Editor,
  type NodeViewProps,
} from "@tiptap/react";
import { BookmarkPlus, SquareSlash, type LucideIcon } from "lucide-react";
import { useSkills } from "@/hooks/use-skills";
import type { MessageSkill } from "@/lib/skills";

// Slash commands in the AI chat's message box. Every command is one of the
// user's skills. This has the list, the "/word" being typed, and the chip a
// picked skill becomes. The composer draws the menu (slash-menu.tsx) and
// decides what picking does.

export type SlashCommand = {
  /** The skill's id. */
  id: string;
  /** Typed as "/name". Empty for the row that isn't a skill. */
  name: string;
  description: string;
  icon: LucideIcon;
  /**
   * - "skill": sent to the assistant with the skill's instructions.
   * - "save": opens the skill form with the message; a row at the end.
   */
  kind: "skill" | "save";
  /** Shown in place of the description for the row that isn't a skill. */
  label?: string;
};

export const saveAsSkillRow: SlashCommand = {
  id: "save-as-skill",
  name: "",
  label: "Save this message as a skill",
  description: "",
  icon: BookmarkPlus,
  kind: "save",
};

/** The user's skills as commands (live). Undefined until they've loaded. */
export const useSlashCommands = (): SlashCommand[] | undefined =>
  useSkills()?.map(
    ({ id, name, description }): SlashCommand => ({
      id,
      name,
      description,
      icon: SquareSlash,
      kind: "skill",
    })
  );

/** The skills a typed "/word" matches: names that start with it first. */
export const matchCommands = (commands: SlashCommand[], query: string) => [
  ...commands.filter((command) => command.name.startsWith(query)),
  ...commands.filter(
    (command) =>
      !command.name.startsWith(query) &&
      (command.name.includes(query) ||
        command.description.toLowerCase().includes(query))
  ),
];

/** The "/word" being typed just before the caret, if there is one. */
export const slashAt = (editor: Editor) => {
  const { $from, empty } = editor.state.selection;
  if (!empty) return null;
  // Chips count as a character that can't be part of the word.
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "￼");
  const found = before.match(/(?:^|\s)\/([A-Za-z0-9-]{0,32})$/);
  return found
    ? {
        from: $from.pos - found[1].length - 1,
        to: $from.pos,
        query: found[1].toLowerCase(),
      }
    : null;
};

/** The message's text without the "/word" being typed. */
export const textWithout = (
  editor: Editor,
  range: { from: number; to: number } | null
) => {
  const { doc } = editor.state;
  const end = doc.content.size;
  const text = range
    ? doc.textBetween(0, range.from, "\n") + doc.textBetween(range.to, end, "\n")
    : doc.textBetween(0, end, "\n");
  return text.trim();
};

/** A command typed out in full, "/name rest", when no chip was picked. */
export const typedCommand = (text: string) => {
  const found = text.match(/^\/([a-z0-9-]+)(?:\s+([\s\S]*))?$/i);
  return found ? { name: found[1].toLowerCase(), rest: found[2] ?? "" } : null;
};

const CommandChip = ({ node }: NodeViewProps) => (
  <NodeViewWrapper
    as="span"
    className="mx-px inline-flex items-center rounded-md bg-muted px-1.5 align-middle text-[13px] font-medium leading-[22px] text-brand"
  >
    /{node.attrs.name}
  </NodeViewWrapper>
);

/**
 * The inline node behind a picked command: one unit to the caret (Backspace
 * removes it whole). It adds nothing to the message's text; the command is
 * sent beside the text (see commandIn).
 */
export const CommandToken = Node.create({
  name: "command",
  group: "inline",
  inline: true,
  atom: true,
  selectable: false,
  addAttributes: () => ({
    id: { default: "" },
    name: { default: "" },
  }),
  parseHTML: () => [{ tag: "span[data-command]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "span",
    mergeAttributes({ "data-command": "" }, HTMLAttributes),
  ],
  renderText: () => "",
  addNodeView: () => ReactNodeViewRenderer(CommandChip),
});

/** The command chip in the message, if there is one. */
export const commandIn = (editor: Editor): MessageSkill | null => {
  let found: MessageSkill | null = null;
  editor.state.doc.descendants((node) => {
    if (!found && node.type.name === "command") {
      found = { id: node.attrs.id, name: node.attrs.name };
    }
  });
  return found;
};

/**
 * Puts a command's chip at the start of the message, in place of the
 * "/word" that was typed and of any chip already there.
 */
export const insertCommand = (
  editor: Editor,
  command: MessageSkill,
  range: { from: number; to: number } | null
) => {
  const { state, view } = editor;
  const { tr, schema } = state;
  if (range) tr.delete(range.from, range.to);
  const chips: number[] = [];
  tr.doc.descendants((node, position) => {
    if (node.type.name === "command") chips.push(position);
  });
  // Last first, so earlier positions stay valid.
  chips.reverse().forEach((position) => tr.delete(position, position + 1));
  // Position 1 is the start of the first paragraph.
  const spaced = tr.doc.textBetween(1, Math.min(2, tr.doc.content.size)) === " ";
  tr.insert(1, [
    schema.nodes.command.create(command),
    ...(spaced ? [] : [schema.text(" ")]),
  ]);
  view.dispatch(tr);
  view.focus();
};
