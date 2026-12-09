import { ChevronsRight } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ChatControlProps {
  onToggleChat: () => void;
}

const toggleButton =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.07] hover:text-foreground";

/** Closes the chat panel. The chat's own header holds it (see NoteChat). */
export function ChatControl({ onToggleChat }: ChatControlProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          className={toggleButton}
          onClick={onToggleChat}
        >
          <ChevronsRight className="h-[18px] w-[18px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Close chat</p>
      </TooltipContent>
    </Tooltip>
  );
}
