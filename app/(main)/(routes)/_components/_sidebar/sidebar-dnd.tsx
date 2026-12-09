"use client";

import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { pointerOutsideOfPreview } from "@atlaskit/pragmatic-drag-and-drop/element/pointer-outside-of-preview";
import { setCustomNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/element/set-custom-native-drag-preview";
import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { useMoveItem } from "@/hooks/use-mutations";
import { keyBetween } from "@/lib/order";
import type { TreeEntity } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

// Drag and drop for the sidebar tree. Each row is wrapped in <SortableRow>,
// which makes it draggable and a place to drop: on its top or bottom edge to
// put the dragged item before or after it (a blue line shows where, indented
// to the level it will land on), or on the middle of a folder to move it
// inside. The rows themselves don't know about any of it.
//
// It uses the browser's own drag and drop (through pragmatic-drag-and-drop),
// which gives the translucent preview and long-press dragging on touch
// screens for free.

/** One row of a list, with the key it's sorted by (see lib/order.ts). */
export type Sibling = { entity: TreeEntity; id: string; key: string };

/** Where a row sits in the tree. */
export interface RowPlace {
  entity: TreeEntity;
  id: string;
  /** The folder the row is in; null at the top level. */
  parentFolderId: string | null;
  level: number;
  /** Every row of the list it's in, in order, and its own position there. */
  siblings: Sibling[];
  index: number;
}

/** What is being dragged. */
type Dragged = { entity: TreeEntity; id: string; parentFolderId: string | null };

const DRAGGED = "notepal-sidebar-item";
const draggedFrom = (data: Record<string, unknown>) =>
  DRAGGED in data ? (data[DRAGGED] as Dragged) : null;

/** Where a drop would put the item. */
type Drop =
  | { type: "inside" }
  | {
      type: "line";
      edge: "top" | "bottom";
      /** The depth the item lands on, which the line is indented to. */
      level: number;
      parentFolderId: string | null;
      before?: Sibling;
      after?: Sibling;
    };

const sameDrop = (a: Drop | null, b: Drop | null) =>
  a?.type === b?.type &&
  (a?.type !== "line" ||
    b?.type !== "line" ||
    (a.edge === b.edge && a.level === b.level));

/** The folders a list is nested in, outermost first. */
const TreePath = createContext<RowPlace[]>([]);

/** Wraps the contents of a folder, so its rows know where they are. */
export function FolderContents({
  children,
  ...folder
}: RowPlace & { children: ReactNode }) {
  const path = useContext(TreePath);
  return <TreePath value={[...path, folder]}>{children}</TreePath>;
}

// Row geometry, matching the rows' own padding: 8px, plus 14px per level.
const indent = (level: number) => 8 + level * 14;
const ICON_WIDTH = 20;
/** How long to hover over a closed folder before it opens. */
const EXPAND_AFTER_MS = 600;

const DropLine = ({ edge, level }: { edge: "top" | "bottom"; level: number }) => (
  <div
    aria-hidden
    // Centered on the 3px gap between two rows.
    style={{ left: indent(level), [edge]: -2.5 }}
    className="pointer-events-none absolute right-0 z-10 h-0.5 rounded-full bg-brand"
  />
);

interface SortableRowProps extends RowPlace {
  /** For folders: whether it's open, and how to open it. */
  expanded?: boolean;
  onOpen?: () => void;
  children: ReactNode;
}

export function SortableRow({
  expanded,
  onOpen,
  children,
  ...place
}: SortableRowProps) {
  const { entity, id, parentFolderId } = place;
  const ref = useRef<HTMLDivElement>(null);
  const path = useContext(TreePath);
  const { move, moveToEnd } = useMoveItem();
  const [dragging, setDragging] = useState(false);
  const [drop, setDrop] = useState<Drop | null>(null);

  /** Where the dragged item would go if it were dropped at this point. */
  const dropAt = (
    dragged: Dragged,
    pointer: { clientX: number; clientY: number }
  ): Drop | null => {
    const { level, siblings, index } = place;
    if (dragged.entity === entity && dragged.id === id) return null;
    // A folder can't go into itself or anything inside it.
    if (
      dragged.entity === "folders" &&
      path.some((folder) => folder.id === dragged.id)
    ) {
      return null;
    }

    const rect = ref.current!.getBoundingClientRect();
    const y = (pointer.clientY - rect.top) / rect.height;

    if (entity === "folders") {
      // The middle of a folder (and its bottom edge too, once it's open,
      // because what's below it is then its own contents).
      if (y >= 0.25 && (y <= 0.75 || expanded)) return { type: "inside" };
    }
    if (y < 0.5) {
      return {
        type: "line",
        edge: "top",
        level,
        parentFolderId,
        before: siblings[index - 1],
        after: siblings[index],
      };
    }

    // Below the last row of a folder, dragging to the left moves the item
    // out: one level for each step left of the row's own icon, as far as
    // the folders it would leave are themselves the last in their list.
    let depth = level;
    if (index === siblings.length - 1) {
      const start = rect.left + indent(level) + ICON_WIDTH;
      const wanted = Math.max(
        0,
        level - Math.max(0, Math.ceil((start - pointer.clientX) / 14))
      );
      while (depth > wanted) {
        depth--;
        const folder = path[depth];
        if (folder.index !== folder.siblings.length - 1) break;
      }
    }
    const row = depth < level ? path[depth] : place;
    return {
      type: "line",
      edge: "bottom",
      level: depth,
      parentFolderId: row.parentFolderId,
      before: row.siblings[row.index],
      after: row.siblings[row.index + 1],
    };
  };

  const onHover = useEffectEvent(
    (dragged: Dragged | null, pointer: { clientX: number; clientY: number }) => {
      const next = dragged && dropAt(dragged, pointer);
      setDrop((current) => (sameDrop(current, next) ? current : next));
    }
  );

  const onDropped = useEffectEvent(
    (dragged: Dragged | null, pointer: { clientX: number; clientY: number }) => {
      setDrop(null);
      const target = dragged && dropAt(dragged, pointer);
      if (!dragged || !target) return;

      if (target.type === "inside") {
        if (dragged.parentFolderId !== id) {
          moveToEnd(dragged.entity, dragged.id, id);
        }
        onOpen?.();
        return;
      }

      // Dropped right where it already is.
      const isDragged = (row?: Sibling) =>
        row?.entity === dragged.entity && row.id === dragged.id;
      if (isDragged(target.before) || isDragged(target.after)) return;

      move({
        entity: dragged.entity,
        id: dragged.id,
        parentFolderId: target.parentFolderId,
        order: keyBetween(target.before?.key, target.after?.key),
      });
    }
  );

  useEffect(() => {
    const element = ref.current!;
    const dragged: Dragged = { entity, id, parentFolderId };

    const stopDragging = draggable({
      element,
      // Not while its name is being edited.
      canDrag: () => !element.querySelector(".nav-row-input"),
      getInitialData: () => ({ [DRAGGED]: dragged }),
      onGenerateDragPreview: ({ nativeSetDragImage }) =>
        setCustomNativeDragPreview({
          nativeSetDragImage,
          getOffset: pointerOutsideOfPreview({ x: "12px", y: "6px" }),
          render: ({ container }) => {
            // The row's icon and name, as a small card next to the pointer.
            const preview = document.createElement("div");
            preview.className =
              "flex max-w-[240px] items-center gap-2 rounded-md bg-popover px-2 py-1 text-sm font-medium text-foreground shadow-popover";
            // (The icon is an svg, or an emoji the user picked.)
            const icon = element.querySelector("svg, .emoji")?.cloneNode(true);
            if (icon instanceof SVGElement) {
              icon.setAttribute("class", "h-[18px] w-[18px] shrink-0");
            }
            if (icon) preview.append(icon);
            const name = document.createElement("span");
            name.className = "truncate";
            name.textContent =
              element.querySelector(".truncate")?.textContent ?? "";
            preview.append(name);
            container.append(preview);
          },
        }),
      onDragStart: () => setDragging(true),
      onDrop: () => setDragging(false),
    });

    const stopDropping = dropTargetForElements({
      element,
      canDrop: ({ source }) => !!draggedFrom(source.data),
      onDragEnter: ({ source, location }) =>
        onHover(draggedFrom(source.data), location.current.input),
      onDrag: ({ source, location }) =>
        onHover(draggedFrom(source.data), location.current.input),
      onDragLeave: () => onHover(null, { clientX: 0, clientY: 0 }),
      onDrop: ({ source, location }) =>
        onDropped(draggedFrom(source.data), location.current.input),
    });

    return () => {
      stopDragging();
      stopDropping();
    };
  }, [entity, id, parentFolderId]);

  // Hovering over a closed folder for a moment opens it.
  const hoveringInside = drop?.type === "inside";
  const openFolder = useEffectEvent(() => onOpen?.());
  useEffect(() => {
    if (!hoveringInside || expanded) return;
    const timer = setTimeout(openFolder, EXPAND_AFTER_MS);
    return () => clearTimeout(timer);
  }, [hoveringInside, expanded]);

  return (
    <div
      ref={ref}
      className={cn("relative", dragging && "opacity-40")}
    >
      {children}
      {drop?.type === "inside" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-md bg-brand/15"
        />
      )}
      {drop?.type === "line" && (
        <DropLine
          edge={drop.edge}
          level={drop.level}
        />
      )}
    </div>
  );
}

/**
 * The space under the last row of the tree: dropping there moves the item to
 * the end of the top level. It also scrolls the sidebar when something is
 * dragged near its top or bottom edge.
 */
export function RootDropZone({ siblings }: { siblings: Sibling[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { move } = useMoveItem();
  const [over, setOver] = useState(false);

  const onDropped = useEffectEvent((dragged: Dragged | null) => {
    setOver(false);
    const last = siblings.at(-1);
    if (!dragged) return;
    if (last?.entity === dragged.entity && last.id === dragged.id) return;
    move({
      entity: dragged.entity,
      id: dragged.id,
      parentFolderId: null,
      order: keyBetween(last?.key),
    });
  });

  useEffect(() => {
    const element = ref.current!;
    const scroller = element.closest("[data-sidebar-scroll]");

    const stopDropping = dropTargetForElements({
      element,
      canDrop: ({ source }) => !!draggedFrom(source.data),
      onDragEnter: () => setOver(true),
      onDragLeave: () => setOver(false),
      onDrop: ({ source }) => onDropped(draggedFrom(source.data)),
    });
    const stopScrolling = scroller
      ? autoScrollForElements({
          element: scroller,
          canScroll: ({ source }) => !!draggedFrom(source.data),
        })
      : undefined;

    return () => {
      stopDropping();
      stopScrolling?.();
    };
  }, []);

  return (
    <div
      ref={ref}
      className="relative h-8"
    >
      {over && (
        <DropLine
          edge="top"
          level={0}
        />
      )}
    </div>
  );
}
