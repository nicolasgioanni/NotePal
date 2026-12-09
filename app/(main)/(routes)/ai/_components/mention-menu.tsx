"use client";

import { cn } from "@/lib/utils";
import type { ChatSource } from "@/models/types";
import { sourceIcons } from "./source-chip";

const kinds = { document: "Note", flashcards: "Flashcards", quiz: "Quiz" };

interface MentionMenuProps {
  items: ChatSource[];
  activeIndex: number;
  onHover: (index: number) => void;
  onPick: (item: ChatSource) => void;
}

/**
 * The list that opens above the composer while an "@" is being typed. The
 * keyboard stays in the text box, which moves the highlight (see Composer).
 */
export const MentionMenu = ({
  items,
  activeIndex,
  onHover,
  onPick,
}: MentionMenuProps) => (
  <div
    role="listbox"
    aria-label="Mention a note, deck or quiz"
    className="absolute bottom-full left-0 z-20 mb-2 w-72 max-w-full cursor-default rounded-lg bg-popover p-1 text-popover-foreground shadow-popover"
  >
    {items.map((item, index) => {
      const Icon = sourceIcons[item.type];
      return (
        <div
          key={`${item.type}/${item.id}`}
          role="option"
          aria-selected={index === activeIndex}
          onMouseEnter={() => onHover(index)}
          // mousedown, not click: keep the focus (and caret) in the text box.
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(item);
          }}
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
            index === activeIndex && "bg-accent text-accent-foreground"
          )}
        >
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{item.title}</span>
          <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">
            {kinds[item.type]}
          </span>
        </div>
      );
    })}
  </div>
);
