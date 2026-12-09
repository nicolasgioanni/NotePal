import { ConversationLoading } from "../_components/conversation";

// Shown while a chat's page is on its way: the chat's own frame rather
// than the app's generic page skeleton, so opening a chat doesn't flash.
export default function Loading() {
  return <ConversationLoading />;
}
