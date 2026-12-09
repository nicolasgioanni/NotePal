import { CommandGroup, CommandItem, CommandSeparator } from "../ui/command";
import {
  ArrowDownWideNarrow,
  CheckCheck,
  RefreshCcwDot,
  StepForward,
  WrapText,
} from "lucide-react";

const options = [
  {
    value: "improve",
    label: "Improve writing",
    icon: RefreshCcwDot,
  },

  {
    value: "fix",
    label: "Fix grammar",
    icon: CheckCheck,
  },
  {
    value: "shorter",
    label: "Make shorter",
    icon: ArrowDownWideNarrow,
  },
  {
    value: "longer",
    label: "Make longer",
    icon: WrapText,
  },
];

/** A row of the Ask AI menu, sized like the rows of the app's other menus. */
export const aiMenuRow = "min-h-8 cursor-pointer gap-x-2.5 rounded-[5px] px-2 py-1";

interface AISelectorCommandsProps {
  onSelect: (option: string) => void;
}

const AISelectorCommands = ({ onSelect }: AISelectorCommandsProps) => {
  return (
    <>
      <CommandGroup heading="Edit selection">
        {options.map((option) => (
          <CommandItem
            onSelect={onSelect}
            className={aiMenuRow}
            key={option.value}
            value={option.value}
          >
            <option.icon className="h-4 w-4 text-muted-foreground" />
            {option.label}
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Write">
        <CommandItem
          onSelect={onSelect}
          value="continue"
          className={aiMenuRow}
        >
          <StepForward className="h-4 w-4 text-muted-foreground" />
          Continue writing
        </CommandItem>
      </CommandGroup>
    </>
  );
};

export default AISelectorCommands;
