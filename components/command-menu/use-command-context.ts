"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useSendChatMessage } from "@/hooks/use-ai-chat";
import { useFavorite } from "@/hooks/use-item-state";
import {
  useAllDocuments,
  useAllFlashcardDecks,
  useAllQuizzes,
} from "@/hooks/use-live-data";
import {
  newId,
  useCreateDocument,
  useCreateFolder,
  useDeleteItem,
  useRenameItem,
} from "@/hooks/use-mutations";
import { useOpenItem } from "@/hooks/use-open-item";
import type { CommandContext, OpenItem } from "./types";

/**
 * Gathers what commands need from the app's existing hooks. The lists are
 * the ones search already listens to, and they leave out the trash, so an
 * item in the trash has no actions.
 */
export const useCommandContext = (openTrash: () => void): CommandContext => {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const send = useSendChatMessage();
  const createNote = useCreateDocument();
  const createFolder = useCreateFolder();

  const { documents } = useAllDocuments();
  const { flashcardDecks } = useAllFlashcardDecks();
  const { quizzes } = useAllQuizzes();
  const lists = { documents, flashcardDecks, quizzes };
  const onScreen = useOpenItem();
  const item =
    onScreen && lists[onScreen.entity].find(({ id }) => id === onScreen.id);
  const open =
    onScreen && item ? ({ entity: onScreen.entity, item } as OpenItem) : undefined;

  const favorite = useFavorite(open?.entity ?? "documents", open?.item.id);
  const rename = {
    documents: useRenameItem("documents"),
    flashcardDecks: useRenameItem("flashcardDecks"),
    quizzes: useRenameItem("quizzes"),
  };
  const trash = {
    documents: useDeleteItem("documents"),
    flashcardDecks: useDeleteItem("flashcardDecks"),
    quizzes: useDeleteItem("quizzes"),
  };

  return {
    open,
    favorited: favorite.favorited,
    theme,
    go: (path) => router.push(path),
    createNote: () => createNote(),
    createFolder: () => createFolder(),
    ask: (content, attachments) => {
      // The chat's id is made here, as on Home, so its page can show the
      // question while the server is still creating the chat.
      const id = newId();
      void send(id, { content, attachments });
      router.push(`/ai/${id}`);
    },
    toggleFavorite: favorite.toggle,
    renameOpenItem: (title) => {
      if (!open) return;
      rename[open.entity].mutate({
        id: open.item.id!,
        title: title.trim() || "Untitled",
      });
    },
    trashOpenItem: () => {
      if (open) trash[open.entity].mutate(open.item.id!);
    },
    setTheme,
    openTrash,
  };
};
