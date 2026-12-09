"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerLeftUp, File } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ItemIcon } from "@/components/item-icon";
import { useAllDocuments } from "@/hooks/use-live-data";
import { backlinksTo, noteHref } from "@/lib/note-links";

/**
 * "N backlinks" under the title, like Notion: the notes that link to this
 * one. Worked out from the notes already in the client cache (a scan of each
 * note's Markdown for this note's URL), so nothing extra is stored.
 */
export function Backlinks({ noteId }: { noteId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { documents } = useAllDocuments();
  const backlinks = useMemo(
    () => backlinksTo(noteId, documents),
    [noteId, documents]
  );

  if (backlinks.length === 0) return null;

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger className="-ml-1.5 mb-2 flex h-6 items-center gap-1.5 rounded px-1.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055] motion-reduce:transition-none">
        <CornerLeftUp className="h-3.5 w-3.5" />
        {backlinks.length} {backlinks.length === 1 ? "backlink" : "backlinks"}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-[300px] w-[300px] overflow-y-auto p-1"
      >
        <p className="section-label px-2 py-1.5">Linked from</p>
        {backlinks.map((note) => (
          <button
            key={note.id}
            type="button"
            className="nav-row text-left"
            onMouseEnter={() => router.prefetch(noteHref(note.id!))}
            onClick={() => {
              setOpen(false);
              router.push(noteHref(note.id!));
            }}
          >
            <ItemIcon
              icon={note.icon}
              fallback={File}
            />
            <span className="truncate">{note.title || "Untitled"}</span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
