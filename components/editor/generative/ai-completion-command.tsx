import { CommandGroup, CommandItem, CommandSeparator } from "../ui/command";
import { Check, TextQuote, TrashIcon } from "lucide-react";
import { aiMenuRow } from "./ai-selector-commands";

const AICompletionCommands = ({
  onReplace,
  onInsertBelow,
  onDiscard,
}: {
  /** Left out when the text isn't a rewrite of the selection. */
  onReplace?: () => void;
  onInsertBelow: () => void;
  onDiscard: () => void;
}) => {
  return (
    <>
      <CommandGroup>
        {onReplace && (
          <CommandItem
            className={aiMenuRow}
            value="replace"
            onSelect={onReplace}
          >
            <Check className="h-4 w-4 text-muted-foreground" />
            Replace selection
          </CommandItem>
        )}
        <CommandItem
          className={aiMenuRow}
          value="insert"
          onSelect={onInsertBelow}
        >
          <TextQuote className="h-4 w-4 text-muted-foreground" />
          Insert below
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />

      <CommandGroup>
        <CommandItem
          onSelect={onDiscard}
          value="discard"
          className={aiMenuRow}
        >
          <TrashIcon className="h-4 w-4 text-muted-foreground" />
          Discard
        </CommandItem>
      </CommandGroup>
    </>
  );
};

export default AICompletionCommands;
