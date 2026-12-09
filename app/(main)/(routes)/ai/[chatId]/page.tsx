"use client";

import { useParams } from "next/navigation";
import { Conversation } from "../_components/conversation";

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  // Keyed, so moving between chats starts with a fresh box and scroll.
  return (
    <Conversation
      key={chatId}
      chatId={chatId}
    />
  );
}
