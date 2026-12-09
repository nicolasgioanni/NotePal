import { ChatControl } from "./chat-control";
import { NoteChat } from "./note-chat";

interface ChatBarProps {
  onToggleChat: () => void;
}

export function ChatBar({ onToggleChat }: ChatBarProps) {
  return (
    <div className="min-h-0 flex-1">
      <NoteChat trailing={<ChatControl onToggleChat={onToggleChat} />} />
    </div>
  );
}
