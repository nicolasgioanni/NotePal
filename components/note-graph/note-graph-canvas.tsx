"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Maximize, Minus, Plus } from "lucide-react";
import type { NoteGraph } from "@/lib/note-graph";
import { noteHref } from "@/lib/note-links";
import {
  createGraphRenderer,
  type GraphOptions,
  type GraphRenderer,
} from "./renderer";

export interface NoteGraphCanvasProps extends GraphOptions {
  graph: NoteGraph;
  /** Called just before a clicked note is opened. */
  onOpen?: () => void;
}

const controlClass =
  "flex h-7 w-7 items-center justify-center text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:bg-foreground/[0.07] focus-visible:text-foreground";

/**
 * The graph itself: a canvas that fills its (positioned) parent, with zoom
 * buttons in the corner. Loaded only in the browser, through note-graph.tsx.
 */
export default function NoteGraphCanvas({
  graph,
  focusId,
  folderColors,
  onOpen,
}: NoteGraphCanvasProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<GraphRenderer | null>(null);
  const openRef = useRef<(noteId: string, newTab: boolean) => void>(null);

  useEffect(() => {
    openRef.current = (noteId, newTab) => {
      if (newTab) return void window.open(noteHref(noteId), "_blank");
      onOpen?.();
      router.push(noteHref(noteId));
    };
  }, [onOpen, router]);

  useEffect(() => {
    const renderer = createGraphRenderer(canvasRef.current!, (noteId, newTab) =>
      openRef.current?.(noteId, newTab)
    );
    rendererRef.current = renderer;
    return () => {
      rendererRef.current = null;
      renderer.destroy();
    };
  }, []);

  useEffect(() => {
    rendererRef.current?.setGraph(graph, { focusId, folderColors });
  }, [graph, focusId, folderColors]);

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Graph of ${graph.nodes.length} notes and ${graph.links.length} links`}
        className="absolute inset-0 h-full w-full touch-none select-none"
      />
      <div className="absolute bottom-3 right-3 flex flex-col overflow-hidden rounded-md bg-popover shadow-popover">
        <button
          type="button"
          aria-label="Zoom in"
          className={controlClass}
          onClick={() => rendererRef.current?.zoomBy(1.3)}
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          className={controlClass}
          onClick={() => rendererRef.current?.zoomBy(1 / 1.3)}
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Fit the graph to the view"
          className={controlClass}
          onClick={() => rendererRef.current?.fit()}
        >
          <Maximize className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );
}
