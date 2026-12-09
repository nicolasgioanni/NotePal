"use client";

import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { File, FileX } from "lucide-react";
import { useRouter } from "next/navigation";
import { ItemIcon } from "@/components/item-icon";
import { useAllDocuments } from "@/hooks/use-live-data";
import { noteHref } from "@/lib/note-links";
import { cn } from "@/lib/utils";
import { noteTitles } from "./store";

/** A page link in the editor: the linked note's icon and current title. */
export function PageLinkView({ node, selected }: NodeViewProps) {
  const id = node.attrs.id as string;
  const router = useRouter();
  const { documents, isLoading } = useAllDocuments();

  const note = documents.find((document) => document.id === id);
  // Until the notes have loaded we can't tell, so show the saved title.
  const deleted = !note && !isLoading;
  const title =
    note?.title ||
    noteTitles.get(id) ||
    (node.attrs.label as string) ||
    "Untitled";

  const open = (event: React.MouseEvent) => {
    event.preventDefault();
    if (deleted) return;
    if (event.metaKey || event.ctrlKey) {
      window.open(noteHref(id), "_blank", "noopener");
    } else {
      router.push(noteHref(id));
    }
  };

  return (
    <NodeViewWrapper
      as="span"
      className={cn(
        "page-link",
        deleted && "page-link-deleted",
        selected && "page-link-selected"
      )}
    >
      <a
        href={deleted ? undefined : noteHref(id)}
        onClick={open}
        onMouseEnter={() => !deleted && router.prefetch(noteHref(id))}
        title={deleted ? "This note was deleted" : undefined}
        draggable={false}
      >
        <ItemIcon
          icon={note?.icon}
          fallback={deleted ? FileX : File}
          size={17}
          className="page-link-icon"
        />
        <span className="page-link-title">{title}</span>
      </a>
    </NodeViewWrapper>
  );
}
