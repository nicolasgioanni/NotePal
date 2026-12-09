"use client";

import { CommandItem, CommandShortcut } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { commandValue } from "./filter";
import { formatShortcut } from "./shortcuts";
import type { Command, CommandContext } from "./types";

interface CommandRowsProps {
  commands: Command[];
  context: CommandContext;
  onSelect: (command: Command) => void;
}

/** One row per command: icon, label, then its hint or shortcut. */
export const CommandRows = ({
  commands,
  context,
  onSelect,
}: CommandRowsProps) =>
  commands.map((command) => {
    const hint = command.hint?.(context);
    return (
      <CommandItem
        key={command.id}
        value={commandValue(command.label, command.destructive)}
        keywords={command.keywords}
        onSelect={() => onSelect(command)}
        className={cn(
          "cursor-pointer",
          command.destructive && "data-[selected=true]:text-destructive"
        )}
      >
        <command.icon
          className={cn(
            "mr-2 shrink-0",
            !command.destructive && "text-muted-foreground"
          )}
        />
        <span className="truncate">{command.label}</span>
        {hint && (
          <span className="ml-auto shrink-0 pl-3 text-xs text-muted-foreground">
            {hint}
          </span>
        )}
        {/* No keyboard to press them with on a phone. */}
        {command.shortcut && (
          <CommandShortcut className="hidden shrink-0 pl-3 tracking-normal sm:inline">
            {formatShortcut(command.shortcut)}
          </CommandShortcut>
        )}
      </CommandItem>
    );
  });
