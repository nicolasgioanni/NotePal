"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronDown,
  CircleCheck,
  FileText,
  Folder as FolderIcon,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useImport } from "@/hooks/use-import";
import { useAllDocuments, useAllFolders } from "@/hooks/use-live-data";
import {
  IMPORT_ACCEPT,
  MAX_IMPORT_LABEL,
  importKind,
  importProblem,
} from "@/lib/import/limits";
import { cn } from "@/lib/utils";
import { Folder } from "@/models/types";

interface ImportItem {
  key: number;
  name: string;
  status: "waiting" | "importing" | "done" | "error";
  /** The error, or remarks such as "2 images were skipped." */
  message?: string;
  noteId?: string;
  title?: string;
  /** A PDF that is also being tidied with AI, which takes longer. */
  slow?: boolean;
}

/** "Biology 101 / Week 2" for a nested folder. */
export const folderPath = (folder: Folder, folders: Folder[]) => {
  const names = [folder.title];
  let parent = folder.parentFolderId;
  // The length check guards against a cycle in bad data.
  while (parent && names.length < 20) {
    const found = folders.find((f) => f.id === parent);
    if (!found) break;
    names.unshift(found.title);
    parent = found.parentFolderId;
  }
  return names.join(" / ");
};

const ImportBody = ({ onClose }: { onClose: () => void }) => {
  const router = useRouter();
  const params = useParams();
  const requestedFolderId = useImport((store) => store.folderId);
  const { folders } = useAllFolders();
  const { documents } = useAllDocuments();

  // Default destination: the folder the dialog was opened from, else the
  // folder of the note that's open, else the top level.
  const openNote = documents.find((note) => note.id === params.documentId);
  const [chosenFolderId, setChosenFolderId] = useState<string | null>();
  const wantedFolderId =
    chosenFolderId !== undefined
      ? chosenFolderId
      : (requestedFolderId ?? openNote?.parentFolderId ?? null);
  const folder = folders.find((f) => f.id === wantedFolderId);
  const folderId = folder?.id ?? null;

  const [cleanup, setCleanup] = useState(false);
  const [items, setItems] = useState<ImportItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Files are uploaded one after another, in the order they were added.
  const queue = useRef<{ key: number; file: File; folderId: string | null; cleanup: boolean }[]>([]);
  const running = useRef(false);
  const nextKey = useRef(0);
  const abort = useRef<AbortController | null>(null);

  // Closing the dialog cancels what hasn't been imported yet.
  useEffect(() => {
    const controller = new AbortController();
    abort.current = controller;
    return () => controller.abort();
  }, []);

  const update = (key: number, change: Partial<ImportItem>) =>
    setItems((list) =>
      list.map((item) => (item.key === key ? { ...item, ...change } : item))
    );

  const importOne = async (job: (typeof queue.current)[number]) => {
    update(job.key, { status: "importing" });

    const body = new FormData();
    body.append("file", job.file);
    if (job.folderId) body.append("parentFolderId", job.folderId);
    if (job.cleanup) body.append("cleanup", "1");

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        body,
        signal: abort.current?.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          result.error ||
            (response.status === 413
              ? `Too large. The limit is ${MAX_IMPORT_LABEL}.`
              : "Couldn't import this file.")
        );
      }
      const done: Partial<ImportItem> = {
        status: "done",
        noteId: result.id,
        title: result.title,
        message: (result.notes as string[] | undefined)?.join(" "),
      };
      update(job.key, done);
      return done;
    } catch (error) {
      if (abort.current?.signal.aborted) return null;
      update(job.key, {
        status: "error",
        message:
          error instanceof TypeError
            ? "Couldn't reach the server. Check your connection."
            : (error as Error).message,
      });
      return null;
    }
  };

  const run = async () => {
    if (running.current) return;
    running.current = true;
    const imported: Partial<ImportItem>[] = [];
    while (queue.current.length > 0 && !abort.current?.signal.aborted) {
      const result = await importOne(queue.current.shift()!);
      if (result) imported.push(result);
    }
    running.current = false;
    if (abort.current?.signal.aborted) return;

    // One file: go straight to the new note. Several (rejected ones
    // included): stay on the list, so every result can be read.
    if (nextKey.current === 1 && imported.length === 1 && imported[0].noteId) {
      toast.success(`Imported "${imported[0].title}".`, {
        description: imported[0].message,
      });
      onClose();
      router.push(`/documents/${imported[0].noteId}`);
    }
  };

  const addFiles = (files: File[]) => {
    if (files.length === 0) return;
    const added: ImportItem[] = files.map((file) => {
      const key = nextKey.current++;
      const problem = importProblem(file.name, file.size);
      if (!problem) queue.current.push({ key, file, folderId, cleanup });
      return {
        key,
        name: file.name,
        status: problem ? "error" : "waiting",
        message: problem ?? undefined,
        slow: cleanup && importKind(file.name) === "pdf",
      };
    });
    setItems((list) => [...list, ...added]);
    run();
  };

  const openNoteFromList = (noteId: string) => {
    onClose();
    router.push(`/documents/${noteId}`);
  };

  const busy = items.some(
    (item) => item.status === "waiting" || item.status === "importing"
  );
  const doneCount = items.filter((item) => item.status === "done").length;
  const failedCount = items.filter((item) => item.status === "error").length;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Import</DialogTitle>
        <DialogDescription>
          Turn Markdown, Word and PDF files into notes.
        </DialogDescription>
      </DialogHeader>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "flex w-full flex-col items-center gap-y-1.5 rounded-lg border border-dashed border-input px-4 text-center outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:border-ring focus-visible:bg-foreground/[0.03]",
          items.length > 0 ? "py-4" : "py-8",
          dragging && "border-brand bg-brand/[0.06] hover:bg-brand/[0.06]"
        )}
      >
        <Upload className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm">
          Drop files here or <span className="font-medium text-brand">choose files</span>
        </span>
        <span className="text-xs text-muted-foreground">
          .md, .txt, .docx and .pdf, up to {MAX_IMPORT_LABEL} each. Images
          inside documents are skipped.
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={IMPORT_ACCEPT}
        className="hidden"
        onChange={(e) => {
          addFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      <div className="flex flex-col gap-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-x-3">
          <span className="text-muted-foreground">Add to</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex h-7 min-w-0 items-center gap-x-1.5 rounded-md px-2 outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055]">
                <FolderIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">
                  {folder ? folderPath(folder, folders) : "Documents"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="max-h-64 w-60 overflow-y-auto"
            >
              {[null, ...folders].map((option) => (
                <DropdownMenuItem
                  key={option?.id ?? "root"}
                  className="cursor-pointer"
                  onClick={() => setChosenFolderId(option?.id ?? null)}
                >
                  <span className="truncate">
                    {option ? folderPath(option, folders) : "Documents (top level)"}
                  </span>
                  {(option?.id ?? null) === folderId && (
                    <Check className="ml-auto h-4 w-4 shrink-0 pl-0.5 text-muted-foreground" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <label className="flex cursor-pointer items-start gap-x-2.5">
          <input
            type="checkbox"
            checked={cleanup}
            onChange={(e) => setCleanup(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[hsl(var(--brand))]"
          />
          <span>
            Clean up PDFs with AI
            <span className="block text-xs text-muted-foreground">
              Rebuilds headings, lists and tables from the extracted text.
              Slower, and best for PDFs of a few pages.
            </span>
          </span>
        </label>
      </div>

      {items.length > 0 && (
        <div className="-mx-2 flex max-h-56 flex-col gap-y-px overflow-y-auto">
          {items.map((item) => {
            const Icon =
              item.status === "done"
                ? CircleCheck
                : item.status === "error"
                  ? AlertCircle
                  : item.status === "importing"
                    ? Loader2
                    : FileText;
            const row = (
              <>
                <Icon
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0 text-muted-foreground",
                    item.status === "done" && "text-brand",
                    item.status === "error" && "text-destructive",
                    item.status === "importing" &&
                      "animate-spin motion-reduce:animate-none"
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">
                    {item.title ?? item.name}
                  </span>
                  <span
                    className={cn(
                      "block text-xs text-muted-foreground",
                      item.status === "error" && "text-destructive"
                    )}
                  >
                    {item.status === "waiting" && "Waiting"}
                    {item.status === "importing" &&
                      (item.slow ? "Importing and cleaning up…" : "Importing…")}
                    {item.status === "done" &&
                      ["Imported.", item.message].filter(Boolean).join(" ")}
                    {item.status === "error" && item.message}
                  </span>
                </span>
                {item.status === "done" && (
                  <span className="mt-0.5 shrink-0 text-xs text-muted-foreground">
                    Open
                  </span>
                )}
              </>
            );
            const rowClass =
              "flex w-full items-start gap-x-2.5 rounded-md px-2 py-1.5 text-left text-sm";
            return item.status === "done" && item.noteId ? (
              <button
                key={item.key}
                className={cn(
                  rowClass,
                  "outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055]"
                )}
                onClick={() => openNoteFromList(item.noteId!)}
              >
                {row}
              </button>
            ) : (
              <div
                key={item.key}
                className={rowClass}
              >
                {row}
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex items-center justify-between gap-x-3">
          <span
            className="text-xs text-muted-foreground"
            aria-live="polite"
          >
            {busy
              ? `Importing ${Math.min(doneCount + failedCount + 1, items.length)} of ${items.length}…`
              : `${doneCount} of ${items.length} imported`}
          </span>
          <Button
            size="sm"
            variant={busy ? "outline" : "default"}
            onClick={onClose}
          >
            {busy ? "Cancel" : "Done"}
          </Button>
        </div>
      )}
    </>
  );
};

/** The import dialog. Mounted once in the app layout; opened with useImport. */
export const ImportDialog = () => {
  const isOpen = useImport((store) => store.isOpen);
  const onClose = useImport((store) => store.onClose);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="gap-5 sm:max-w-md">
        {/* Rendered only while open, so every import starts from a clean list. */}
        <ImportBody onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};
