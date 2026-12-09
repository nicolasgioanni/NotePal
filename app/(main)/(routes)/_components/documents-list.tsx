"use client";
import { Document } from "@/models/types";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { DocumentItem } from "./document-item";
import { FolderItem } from "./_sidebar/folder-item";
import { FlashcardDeckItem } from "./flashcard-deck-item";
import { useDocuments, useFolders, useFlashcardDecks, useQuizzes } from "@/hooks/use-live-data";
import { QuizItem } from "./quiz-item";
import { compareKeys, orderKey } from "@/lib/order";
import type { TreeEntity } from "@/lib/query-keys";
import {
  FolderContents,
  RootDropZone,
  SortableRow,
  type RowPlace,
  type Sibling,
} from "./_sidebar/sidebar-dnd";

interface DocumentsListProps {
  parentFolderId?: string;
  level?: number;
  data?: Document[];
}

export const DocumentsList = ({
  parentFolderId,
  level = 0,
}: DocumentsListProps) => {
  const params = useParams();
  const router = useRouter();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const {
    documents,
    isLoading: documentsLoading,
    error: documentsError,
  } = useDocuments(parentFolderId);
  const {
    folders,
    isLoading: foldersLoading,
    error: foldersError,
  } = useFolders(parentFolderId);
  const {
    flashcardDecks,
    isLoading: flashcardDecksLoading,
    error: flashcardDeckError,
  } = useFlashcardDecks(parentFolderId);
  const {
    quizzes,
    isLoading: quizzesLoading,
    error: quizzesError,
  } = useQuizzes(parentFolderId);

  const onExpand = (id?: string) => {
    if (!id) return;
    setExpanded((prevExpanded) => ({
      ...prevExpanded,
      [id]: !prevExpanded[id],
    }));
  };

  // Folders, notes, decks and quizzes share one order (see lib/order.ts),
  // which is what drag and drop changes.
  const siblings: Sibling[] = (
    [
      ["folders", folders],
      ["documents", documents],
      ["flashcardDecks", flashcardDecks],
      ["quizzes", quizzes],
    ] as [TreeEntity, { id?: string; order?: string }[]][]
  )
    .flatMap(([entity, items]) =>
      items.map((item) => ({
        entity,
        id: item.id!,
        key: orderKey(entity, item),
      }))
    )
    .sort((a, b) => compareKeys(a.key, b.key) || compareKeys(a.id, b.id));
  const positions = new Map(siblings.map((row, index) => [row.id, index]));

  /** Where a row is in the tree, for <SortableRow>. */
  const place = (entity: TreeEntity, id?: string): RowPlace => ({
    entity,
    id: id!,
    parentFolderId: parentFolderId ?? null,
    level,
    siblings,
    index: positions.get(id!) ?? 0,
  });

  // Rows aren't <Link>s (they contain their own menu buttons), so prefetch
  // the whole page on hover to make the click feel instant.
  const onPrefetch = (path: string, id?: string) => {
    if (id) router.prefetch(`/${path}/${id}`, { kind: "full" });
  };

  const onRedirect = (path: string, documentId?: string) => {
    if (!documentId) return;

    router.push(`/${path}/${documentId}`);
  };

  if (
    documentsLoading ||
    foldersLoading ||
    flashcardDecksLoading ||
    quizzesLoading
  ) {
    return (
      <div className="flex flex-col gap-y-[3px]">
        <DocumentItem.Skeleton level={level} />
        {level === 0 && (
          <>
            <DocumentItem.Skeleton level={level} />
            <DocumentItem.Skeleton level={level} />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-y-[3px]">
      <p
        style={{ paddingLeft: `${8 + level * 14}px` }}
        className={cn(
          "hidden py-1 text-sm font-medium text-muted-foreground/60",
          folders.length === 0 &&
            documents.length === 0 &&
            flashcardDecks.length === 0 &&
            quizzes.length === 0 &&
            "block"
        )}
      >
        {folders.length === 0 &&
        documents.length === 0 &&
        flashcardDecks.length === 0 &&
        quizzes.length === 0 &&
        !parentFolderId
          ? "No documents yet"
          : "No pages inside"}
      </p>
      {[
        ...folders.map((folder) => (
          <div
            key={folder.id}
            className="flex flex-col gap-y-[3px]"
          >
            <SortableRow
              {...place("folders", folder.id)}
              expanded={expanded[folder.id!]}
              onOpen={() =>
                setExpanded((prev) => ({ ...prev, [folder.id!]: true }))
              }
            >
              <FolderItem
                id={folder.id!}
                label={folder.title}
                icon={folder.icon}
                onClick={() => onExpand(folder.id)}
                expanded={expanded[folder.id!]}
                level={level}
              />
            </SortableRow>
            <div className={cn("hidden", expanded[folder.id!] && "block")}>
              <FolderContents {...place("folders", folder.id)}>
                <DocumentsList
                  parentFolderId={folder.id}
                  level={level + 1}
                />
              </FolderContents>
            </div>
          </div>
        )),
        ...documents.map((document) => (
          <SortableRow
            key={document.id}
            {...place("documents", document.id)}
          >
            <DocumentItem
              id={document.id as string}
              label={document.title}
              icon={document.icon}
              onClick={() => onRedirect("documents", document.id)}
              onPrefetch={() => onPrefetch("documents", document.id)}
              active={params.documentId === document.id}
              level={level}
            />
          </SortableRow>
        )),
        ...flashcardDecks.map((deck) => (
          <SortableRow
            key={deck.id}
            {...place("flashcardDecks", deck.id)}
          >
            <FlashcardDeckItem
              id={deck.id as string}
              label={deck.title}
              icon={deck.icon}
              onClick={() => onRedirect("flashcards", deck.id)}
              onPrefetch={() => onPrefetch("flashcards", deck.id)}
              active={params.flashcardDeckId === deck.id}
              level={level}
            />
          </SortableRow>
        )),
        ...quizzes.map((quiz) => (
          <SortableRow
            key={quiz.id}
            {...place("quizzes", quiz.id)}
          >
            <QuizItem
              id={quiz.id as string}
              label={quiz.title}
              icon={quiz.icon}
              onClick={() => onRedirect("quiz", quiz.id)}
              onPrefetch={() => onPrefetch("quiz", quiz.id)}
              active={params.quizId === quiz.id}
              level={level}
            />
          </SortableRow>
        )),
        // In their shared order, rather than kind by kind.
      ].sort(
        (a, b) => (positions.get(a.key!) ?? 0) - (positions.get(b.key!) ?? 0)
      )}
      {level === 0 && <RootDropZone siblings={siblings} />}
    </div>
  );
};
