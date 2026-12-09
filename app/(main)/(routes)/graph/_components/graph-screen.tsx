"use client";

import { useMemo } from "react";
import { Waypoints } from "lucide-react";
import { NoteGraphView } from "@/components/note-graph/note-graph";
import { useAllDocuments, useAllFolders } from "@/hooks/use-live-data";
import useLocalStorage from "@/hooks/use-local-storage";
import {
  buildNoteGraph,
  folderColors,
  withoutUnlinked,
} from "@/lib/note-graph";
import { PageTopbar } from "../../_components/page-topbar";
import { GraphSkeleton } from "./graph-skeleton";

/**
 * The graph page: every note as a dot and every link between two notes as a
 * line, worked out in the browser from the live list of notes.
 */
export const GraphScreen = () => {
  const { documents, isLoading } = useAllDocuments();
  const { folders } = useAllFolders();
  const [hideUnlinked, setHideUnlinked] = useLocalStorage(
    "graph-hide-unlinked",
    false
  );

  const all = useMemo(() => buildNoteGraph(documents), [documents]);
  const graph = useMemo(
    () => (hideUnlinked ? withoutUnlinked(all) : all),
    [all, hideUnlinked]
  );

  // Folders with a note in the graph, in a steady order so each keeps its
  // colour while notes are edited.
  const legend = useMemo(() => {
    const used = new Set(graph.nodes.map((node) => node.folderId));
    return folders
      .filter((folder) => used.has(folder.id!))
      .sort((a, b) => a.id!.localeCompare(b.id!));
  }, [folders, graph]);
  const colors = useMemo(
    () => folderColors(legend.map((folder) => folder.id!)),
    [legend]
  );

  const unlinked = all.nodes.length - withoutUnlinked(all).nodes.length;
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <div className="flex h-full w-full flex-col">
      <PageTopbar
        icon={<Waypoints />}
        title="Graph"
      >
        {!isLoading && all.nodes.length > 0 && (
          <>
            <span className="px-1.5 text-xs text-muted-foreground max-sm:hidden">
              {count(graph.nodes.length, "note")},{" "}
              {count(graph.links.length, "link")}
            </span>
            {unlinked > 0 && (
              <button
                type="button"
                aria-pressed={hideUnlinked}
                onClick={() => setHideUnlinked(!hideUnlinked)}
                className="flex h-7 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07]"
              >
                <span
                  aria-hidden
                  className="flex h-4 w-7 items-center rounded-full bg-foreground/15 p-0.5 transition-colors data-[on=true]:bg-brand"
                  data-on={hideUnlinked}
                >
                  <span
                    className="h-3 w-3 rounded-full bg-white shadow-sm transition-transform data-[on=true]:translate-x-3 motion-reduce:transition-none"
                    data-on={hideUnlinked}
                  />
                </span>
                Hide unlinked notes
              </button>
            )}
          </>
        )}
      </PageTopbar>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {isLoading ? (
          <GraphSkeleton />
        ) : graph.nodes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 px-6 text-center">
            <p className="text-sm font-medium">
              {all.nodes.length === 0 ? "No notes yet" : "No linked notes yet"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              The graph shows your notes and the links between them. To link
              to another note, type [[ or @ in a note and pick it.
            </p>
          </div>
        ) : (
          <>
            <NoteGraphView
              graph={graph}
              folderColors={colors}
            />
            {legend.length > 0 && (
              <ul className="pointer-events-none absolute bottom-3 left-3 flex max-w-[60%] flex-col gap-1 text-xs text-muted-foreground">
                {legend.map((folder) => (
                  <li
                    key={folder.id}
                    className="flex items-center gap-1.5"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: colors.get(folder.id!) }}
                    />
                    <span className="truncate">
                      {folder.title || "Untitled"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
};
