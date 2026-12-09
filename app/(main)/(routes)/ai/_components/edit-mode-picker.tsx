"use client";

import { useState } from "react";
import { Check, ChevronDown, Hand, PencilLine } from "lucide-react";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { AI_EDIT_MODES, type AiEditMode } from "@/lib/settings";

const MODES: Record<
  AiEditMode,
  { icon: typeof Hand; label: string; name: string; description: string }
> = {
  ask: {
    icon: Hand,
    label: "Ask",
    name: "Ask before editing",
    description:
      "NotePal AI shows what it wants to create, change or delete. Nothing changes until you accept it.",
  },
  auto: {
    icon: PencilLine,
    label: "Accept edits",
    name: "Accept edits automatically",
    description:
      "NotePal AI creates, changes and deletes right away. What it did stays in the chat.",
  },
};

/**
 * The composer's edit mode menu: whether NotePal AI asks before it changes
 * anything in the workspace (creating, editing, moving, deleting...), or
 * makes its changes as it goes. The choice is saved in the user's settings,
 * and the server reads it from there.
 */
export const EditModePicker = ({
  onClosed,
}: {
  /** Called once the menu has closed, to put focus back in the box. */
  onClosed?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const { settings } = useSettings();
  const update = useUpdateSettings();
  const current = MODES[settings.aiEditMode];

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Edit mode: ${current.name}`}
          title="Choose whether NotePal AI asks before making changes"
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground data-[state=open]:bg-foreground/[0.07] data-[state=open]:text-foreground"
        >
          <current.icon className="h-3.5 w-3.5 shrink-0" />
          {/* In a note's side panel there is only room for the icon. */}
          <span className="hidden [@container(min-width:26rem)]:inline">
            {current.label}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        className="w-80 p-0"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed?.();
        }}
      >
        <Command>
          <CommandList>
            <CommandGroup heading="When NotePal AI changes your workspace">
              {AI_EDIT_MODES.map((mode) => {
                const { icon: Icon, name, description } = MODES[mode];
                return (
                  <CommandItem
                    key={mode}
                    value={name}
                    onSelect={() => {
                      update({ aiEditMode: mode });
                      setOpen(false);
                    }}
                    className="cursor-pointer items-start gap-2"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block">{name}</span>
                      <span className="block text-xs leading-relaxed text-muted-foreground">
                        {description}
                      </span>
                    </span>
                    {mode === settings.aiEditMode && (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
