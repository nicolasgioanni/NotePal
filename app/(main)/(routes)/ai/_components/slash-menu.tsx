"use client";

import { BookOpen, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SlashCommand } from "./slash-commands";

interface SlashMenuProps {
  /** Empty when the user has no skills yet. */
  items: SlashCommand[];
  activeIndex: number;
  onHover: (index: number) => void;
  onPick: (command: SlashCommand) => void;
  /** The "+" at the top: write a new skill. */
  onCreate: () => void;
  /** The book at the top: see and edit every skill. */
  onLibrary: () => void;
}

const heading = "px-2 py-1.5 text-xs font-medium text-muted-foreground";
const headerButton =
  "flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

/**
 * The list of skills that opens above the composer while a "/" is being
 * typed. It looks like the note editor's slash menu: a heading and one line
 * per row, with what the skill does on the left and what to type on the
 * right. As in Notion, the top right has a book that opens the list of
 * skills and a "+" that starts a new one. The keyboard stays in the text
 * box, which moves the highlight (see Composer).
 */
export const SlashMenu = ({
  items,
  activeIndex,
  onHover,
  onPick,
  onCreate,
  onLibrary,
}: SlashMenuProps) => (
  <div
    // No taller than the room above the message box (on Home the box is
    // near the top of the page), leaving the top bar clear.
    ref={(element) => {
      const box = element?.parentElement?.getBoundingClientRect();
      if (!element || !box) return;
      element.style.maxHeight = `${Math.min(340, Math.max(140, box.top - 60))}px`;
    }}
    className="absolute bottom-full left-0 z-20 mb-2 flex w-80 max-w-full cursor-default flex-col rounded-lg bg-popover p-1 text-popover-foreground shadow-popover"
  >
    <div className="flex shrink-0 items-center justify-between pr-1">
      <p className={heading}>Skills</p>
      <div className="flex items-center gap-0.5">
        {[
          { label: "All skills", icon: BookOpen, run: onLibrary },
          { label: "New skill", icon: Plus, run: onCreate },
        ].map(({ label, icon: Icon, run }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            // mousedown, so the text box isn't blurred (which would close
            // the menu) before the click lands.
            onMouseDown={(event) => {
              event.preventDefault();
              run();
            }}
            className={headerButton}
          >
            <Icon
              size={16}
              strokeWidth={1.75}
            />
          </button>
        ))}
      </div>
    </div>
    <div
      role="listbox"
      aria-label="Skills"
      className="min-h-0 flex-1 overflow-y-auto"
    >
      {items.length === 0 && (
        <p className="px-2 pb-2 pt-0.5 text-sm text-muted-foreground">
          No skills yet. Use + to write one.
        </p>
      )}
      {items.map((command, index) => {
        const Icon = command.icon;
        return (
          <div key={command.id}>
            {/* The row that isn't a skill is set apart. */}
            {!command.name && <div className="my-1 border-t" />}
            <div
              role="option"
              aria-selected={index === activeIndex}
              // Keeps the highlighted row in view as the arrow keys move it.
              ref={
                index === activeIndex
                  ? (element) => element?.scrollIntoView({ block: "nearest" })
                  : undefined
              }
              onMouseMove={() => index !== activeIndex && onHover(index)}
              // mousedown, not click: keep the focus (and caret) in the text box.
              onMouseDown={(event) => {
                event.preventDefault();
                onPick(command);
              }}
              className={cn(
                "flex min-h-8 cursor-pointer items-center gap-x-2.5 rounded-[5px] px-2 py-1 text-sm",
                index === activeIndex && "bg-accent"
              )}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground">
                <Icon
                  size={18}
                  strokeWidth={1.75}
                />
              </span>
              <span className="truncate">
                {command.label ?? (command.description || command.name)}
              </span>
              {command.name && (
                <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground/70">
                  /{command.name}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
