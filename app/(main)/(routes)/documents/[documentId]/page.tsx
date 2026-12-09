"use client";

import { EditorContent } from "./_components/editor-content";
import { useParams } from "next/navigation";
import { useDocumentById } from "@/hooks/use-live-data";
import { useTrackOpened } from "@/hooks/use-item-state";

const DocumentIdPage = () => {
  const params = useParams();
  const { document, isLoading, error } = useDocumentById(
    params.documentId as string
  );
  useTrackOpened("documents", params.documentId as string, !!document && !document.deletedAt);

  return (
    <div className="flex justify-center">
      <EditorContent initialData={document} />
    </div>
  );
};

export default DocumentIdPage;
