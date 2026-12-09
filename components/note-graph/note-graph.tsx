"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { noteHref } from "@/lib/note-links";
import type { NoteGraphCanvasProps } from "./note-graph-canvas";

// The canvas and d3-force are only needed where a graph is shown, and only
// in the browser, so they load as their own chunk and skip the server render.
const NoteGraphCanvas = dynamic(() => import("./note-graph-canvas"), {
  ssr: false,
});

/**
 * A graph of notes and the links between them. Fills its parent, which must
 * be positioned and have a height. Drag to pan, scroll or pinch to zoom,
 * drag a note to move it, hover one to highlight its links, click to open it.
 */
export const NoteGraphView = (props: NoteGraphCanvasProps) => (
  <>
    <NoteGraphCanvas {...props} />
    {/* The canvas has nothing for a screen reader or the keyboard, so the
        same notes are also listed as links. */}
    <ul className="sr-only">
      {props.graph.nodes.map((node) => (
        <li key={node.id}>
          <Link
            href={noteHref(node.id)}
            onClick={props.onOpen}
          >
            {node.title}
          </Link>
        </li>
      ))}
    </ul>
  </>
);
