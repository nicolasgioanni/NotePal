"use client";

import { Check, File, Plus } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAllDocuments } from "@/hooks/use-live-data";
import { MAX_ATTACHMENTS } from "@/lib/ai-chat/protocol";
import type { ChatSource } from "@/models/types";

interface NotePickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: ChatSource[];
  onToggle: (note: ChatSource) => void;
  /** Called once the popover has closed, to put focus back in the box. */
  onClosed?: () => void;
}

/** The composer's "+" button: a searchable list of notes to attach. */
export const NotePicker = ({
  open,
  onOpenChange,
  selected,
  onToggle,
  onClosed,
}: NotePickerProps) => {
  const { documents } = useAllDocuments();
  const notes = [...documents].sort((a, b) => a.title.localeCompare(b.title));
  const full = selected.length >= MAX_ATTACHMENTS;

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Add notes as context"
          title="Add notes as context"
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground data-[state=open]:bg-foreground/[0.07] data-[state=open]:text-foreground"
        >
          <Plus className="h-[18px] w-[18px]" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        className="w-72 p-0"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed?.();
        }}
      >
        <Command>
          <CommandInput placeholder="Search notes..." />
          <CommandList className="max-h-64">
            <CommandEmpty>No notes found</CommandEmpty>
            <CommandGroup
              heading={
                full
                  ? `Up to ${MAX_ATTACHMENTS} notes per message`
                  : "Add notes as context"
              }
            >
              {notes.map((note) => {
                const isSelected = selected.some((s) => s.id === note.id);
                return (
                  <CommandItem
                    key={note.id}
                    value={`${note.id}-${note.title}`}
                    disabled={full && !isSelected}
                    onSelect={() => {
                      onToggle({
                        type: "document",
                        id: note.id!,
                        title: note.title || "Untitled",
                      });
                      // One pick is the usual case: get out of the way.
                      onOpenChange(false);
                    }}
                    className="cursor-pointer gap-2"
                  >
                    <File className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{note.title || "Untitled"}</span>
                    {isSelected && (
                      <Check className="ml-auto h-4 w-4 shrink-0 text-brand" />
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
