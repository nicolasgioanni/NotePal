"use client";

import { commands } from "@/components/command-menu/commands";
import { shortcutKeys } from "@/components/command-menu/shortcuts";
import { SectionTitle } from "./setting-row";

// "Mod" is ⌘ on a Mac and Ctrl elsewhere.
const SHORTCUT_GROUPS: { label: string; shortcuts: [string, string[]][] }[] = [
  {
    label: "Anywhere",
    shortcuts: [
      ["Search or run a command", ["Mod", "K"]],
      // The shortcuts of the command menu's actions.
      ...commands.flatMap(
        ({ label, shortcut }): [string, string[]][] =>
          shortcut ? [[label, shortcutKeys(shortcut)]] : []
      ),
    ],
  },
  {
    label: "Editor",
    shortcuts: [
      ["Open the block menu", ["/"]],
      ["Bold", ["Mod", "B"]],
      ["Italic", ["Mod", "I"]],
      ["Strikethrough", ["Mod", "Shift", "S"]],
      ["Inline code", ["Mod", "E"]],
      ["Undo", ["Mod", "Z"]],
      ["Redo", ["Mod", "Shift", "Z"]],
    ],
  },
  {
    label: "Markdown, at the start of a line",
    shortcuts: [
      ["Heading 1, 2 or 3", ["#", "##", "###"]],
      ["Bullet list", ["-"]],
      ["Numbered list", ["1."]],
      ["To-do list", ["[]"]],
      ["Quote", [">"]],
      ["Code block", ["```"]],
    ],
  },
];

/** Settings > Keyboard shortcuts. */
export function ShortcutsSection() {
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <div>
      <SectionTitle>Keyboard shortcuts</SectionTitle>
      <div className="flex flex-col gap-y-5">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="section-label pb-1">{group.label}</p>
            <ul>
              {group.shortcuts.map(([action, keys]) => (
                <li
                  key={action}
                  className="flex min-h-9 items-center justify-between gap-x-4 border-b border-border/60 py-1 text-sm last:border-b-0"
                >
                  <span>{action}</span>
                  <span className="flex shrink-0 gap-1">
                    {keys.map((key) => (
                      <kbd
                        key={key}
                        className="min-w-6 rounded border bg-sidebar px-1.5 py-0.5 text-center font-sans text-xs text-muted-foreground"
                      >
                        {key === "Mod"
                          ? isMac
                            ? "⌘"
                            : "Ctrl"
                          : key === "Alt" && isMac
                            ? "⌥"
                            : key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Select text in a note to format it or to ask the AI about it.
        </p>
      </div>
    </div>
  );
}
