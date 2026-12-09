// Draws a note graph on a canvas: a force-directed layout from d3-force, with
// pan, zoom (wheel, pinch, buttons), dragging a note, highlighting a hovered
// note's neighbours, and opening a note on click. Plain DOM code with no
// React, so the simulation never goes through a render.

import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import type { GraphNode, NoteGraph } from "@/lib/note-graph";

type Node = GraphNode & SimulationNodeDatum;
type Link = SimulationLinkDatum<Node> & { source: Node; target: Node };

export type GraphOptions = {
  /** The note the graph is about (the local graph); drawn with a ring. */
  focusId?: string;
  /** Colour of each folder's notes. Notes outside a folder are grey. */
  folderColors?: Map<string, string>;
};

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;
/** Below this zoom, only highlighted notes keep their title. */
const LABEL_ZOOM = 0.6;
/** Pointer travel (px) before a press counts as a drag, not a click. */
const DRAG_START = 5;
/** How long a zoom or fit from the buttons takes. */
const GLIDE_MS = 260;
const LINK_LENGTH = 95;
const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

const radiusOf = (node: GraphNode) => {
  const size = Math.min(node.degree, 8) * 1.25;
  return node.icon ? 12 + size : 6 + size;
};

const shorten = (title: string) =>
  title.length > 30 ? `${title.slice(0, 29).trimEnd()}…` : title;

export const createGraphRenderer = (
  canvas: HTMLCanvasElement,
  onOpen: (noteId: string, newTab: boolean) => void
) => {
  const context = canvas.getContext("2d")!;
  let nodes: Node[] = [];
  let links: Link[] = [];
  let neighbours = new Map<string, Set<string>>();
  let options: GraphOptions = {};
  let structure = "";
  let simulation: Simulation<Node, Link> | null = null;

  // Canvas size in CSS pixels, and the view: a point of the graph is drawn
  // at (centre + offset + zoom × point), so resizing keeps the view centred.
  let width = 0;
  let height = 0;
  let view = { x: 0, y: 0, k: 1 };
  /** Until the view has been fitted to the graph once. */
  let needsFit = true;

  let hovered: Node | null = null;
  let colors = readColors();
  let frame = 0;

  function readColors() {
    const style = getComputedStyle(canvas);
    const token = (name: string) => style.getPropertyValue(name).trim();
    return {
      foreground: token("--foreground"),
      muted: token("--muted-foreground"),
      background: token("--background"),
      brand: token("--brand"),
      font: style.fontFamily,
    };
  }

  const hsl = (token: string, alpha = 1) => `hsl(${token} / ${alpha})`;

  // Where to start drawing an emoji so that what is actually painted is
  // centred on a point, per pixel of font size. The text baseline and
  // advance width don't say where the picture sits, so it is measured.
  const emojiOffsets = new Map<string, { x: number; y: number }>();
  const emojiOffset = (emoji: string) => {
    let offset = emojiOffsets.get(emoji);
    if (!offset) {
      const size = 100;
      context.save();
      context.font = `${size}px ${EMOJI_FONT}`;
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      const box = context.measureText(emoji);
      context.restore();
      offset = {
        x: (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2 / size,
        y:
          (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) /
          2 /
          size,
      };
      emojiOffsets.set(emoji, offset);
    }
    return offset;
  };

  // --- Drawing ---

  const draw = () => {
    frame = 0;
    if (!width || !height) return;
    if (needsFit && nodes.length) fit(false);

    const ratio = window.devicePixelRatio || 1;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.translate(width / 2 + view.x, height / 2 + view.y);
    context.scale(view.k, view.k);

    const near = hovered ? neighbours.get(hovered.id) : undefined;
    const lit = (node: Node) =>
      !hovered || node === hovered || !!near?.has(node.id);

    context.lineCap = "round";
    for (const link of links) {
      const active =
        !!hovered && (link.source === hovered || link.target === hovered);
      context.strokeStyle = active
        ? hsl(colors.brand, 0.85)
        : hsl(colors.foreground, hovered ? 0.07 : 0.2);
      context.lineWidth = (active ? 1.75 : 1.25) / Math.sqrt(view.k);
      context.beginPath();
      context.moveTo(link.source.x!, link.source.y!);
      context.lineTo(link.target.x!, link.target.y!);
      context.stroke();
    }

    context.textAlign = "center";
    for (const node of nodes) {
      const radius = radiusOf(node);
      const on = lit(node);
      const color =
        (node.folderId && options.folderColors?.get(node.folderId)) ||
        hsl(colors.muted);
      context.globalAlpha = on ? 1 : 0.25;

      context.beginPath();
      context.arc(node.x!, node.y!, radius, 0, Math.PI * 2);
      if (node.icon) {
        // A tinted disc behind the emoji, outlined in the folder's colour.
        context.fillStyle = hsl(colors.background);
        context.fill();
        context.globalAlpha *= 0.18;
        context.fillStyle = color;
        context.fill();
        context.globalAlpha = on ? 1 : 0.25;
        context.lineWidth = 1.5;
        context.strokeStyle = color;
        context.stroke();
        const size = radius * 1.1;
        const offset = emojiOffset(node.icon);
        context.font = `${size}px ${EMOJI_FONT}`;
        context.textAlign = "left";
        context.textBaseline = "alphabetic";
        context.fillStyle = hsl(colors.foreground);
        context.fillText(
          node.icon,
          node.x! + offset.x * size,
          node.y! + offset.y * size
        );
        context.textAlign = "center";
      } else {
        context.fillStyle = color;
        context.fill();
      }

      if (node.id === options.focusId || node === hovered) {
        context.beginPath();
        context.arc(node.x!, node.y!, radius + 3, 0, Math.PI * 2);
        context.lineWidth = 2;
        context.strokeStyle = hsl(colors.brand);
        context.stroke();
      }

      const highlighted = !!hovered && on;
      if (view.k >= LABEL_ZOOM || highlighted || node.id === options.focusId) {
        // Titles stay a readable size when zoomed out, and grow only a
        // little when zoomed in.
        const size = Math.min(14, Math.max(11, 11 * view.k)) / view.k;
        context.font = `${highlighted ? 600 : 500} ${size}px ${colors.font}`;
        context.textBaseline = "top";
        const label = shorten(node.title);
        const y = node.y! + radius + 5;
        // An outline in the page colour keeps titles readable over lines.
        context.lineWidth = 3 / view.k;
        context.lineJoin = "round";
        context.strokeStyle = hsl(colors.background);
        context.strokeText(label, node.x!, y);
        context.fillStyle = hsl(colors.foreground, highlighted ? 1 : 0.78);
        context.fillText(label, node.x!, y);
      }
    }
    context.globalAlpha = 1;
  };

  const redraw = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  // --- View ---

  // A view change from a button glides there; `target` is where it's going.
  let target: typeof view | null = null;
  let glide = 0;

  const stopGlide = () => {
    cancelAnimationFrame(glide);
    glide = 0;
    target = null;
  };

  const glideTo = (next: typeof view) => {
    stopGlide();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      view = next;
      return redraw();
    }
    target = next;
    const from = view;
    const started = performance.now();
    // The graph point at the middle of the canvas moves in a straight line
    // while the zoom changes by an even ratio, so zooming doesn't drift.
    const centre = (at: typeof view) => ({ x: -at.x / at.k, y: -at.y / at.k });
    const a = centre(from);
    const b = centre(next);
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / GLIDE_MS);
      const eased = 1 - (1 - t) ** 3;
      const k = from.k * (next.k / from.k) ** eased;
      view = {
        k,
        x: -(a.x + (b.x - a.x) * eased) * k,
        y: -(a.y + (b.y - a.y) * eased) * k,
      };
      cancelAnimationFrame(frame);
      draw();
      if (t < 1) glide = requestAnimationFrame(step);
      else stopGlide();
    };
    glide = requestAnimationFrame(step);
  };

  const fit = (animate = true) => {
    if (!nodes.length || !width || !height) return;
    needsFit = false;
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    for (const node of nodes) {
      const radius = radiusOf(node);
      // Room at the sides and below for the title.
      left = Math.min(left, node.x! - radius - 50);
      right = Math.max(right, node.x! + radius + 50);
      top = Math.min(top, node.y! - radius - 10);
      bottom = Math.max(bottom, node.y! + radius + 26);
    }
    const k = Math.min(
      1.4,
      Math.max(
        MIN_ZOOM,
        Math.min(width / (right - left), height / (bottom - top))
      )
    );
    const fitted = {
      k,
      x: (-(left + right) / 2) * k,
      y: (-(top + bottom) / 2) * k,
    };
    if (animate) glideTo(fitted);
    else view = fitted;
  };

  /** `from` zoomed by `factor`, keeping the point under (x, y) where it is. */
  const zoomed = (
    from: typeof view,
    factor: number,
    x = width / 2,
    y = height / 2
  ) => {
    const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, from.k * factor));
    const scale = k / from.k;
    const dx = x - width / 2;
    const dy = y - height / 2;
    return {
      k,
      x: dx - (dx - from.x) * scale,
      y: dy - (dy - from.y) * scale,
    };
  };

  /** Zooming by hand (wheel, pinch) follows the fingers, with no glide. */
  const zoomAt = (factor: number, x?: number, y?: number) => {
    stopGlide();
    view = zoomed(view, factor, x, y);
    redraw();
  };

  const toGraph = (x: number, y: number) => ({
    x: (x - width / 2 - view.x) / view.k,
    y: (y - height / 2 - view.y) / view.k,
  });

  /** The note under a point of the canvas (the one drawn on top wins). */
  const nodeAt = (x: number, y: number) => {
    const point = toGraph(x, y);
    // A little slack, more for a finger than a mouse.
    const slack = 6 / view.k;
    for (let index = nodes.length - 1; index >= 0; index -= 1) {
      const node = nodes[index];
      const reach = radiusOf(node) + slack;
      if ((node.x! - point.x) ** 2 + (node.y! - point.y) ** 2 <= reach ** 2) {
        return node;
      }
    }
    return null;
  };

  // --- Data ---

  const setGraph = (graph: NoteGraph, next: GraphOptions = {}) => {
    options = next;
    const known = new Map(nodes.map((node) => [node.id, node]));
    // Notes already on screen keep their position (and the same object, so
    // the simulation carries on); only titles, icons and counts change.
    nodes = graph.nodes.map((node) =>
      Object.assign(known.get(node.id) ?? {}, node)
    );
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const pairs = graph.links.filter(
      (link) => byId.has(link.source) && byId.has(link.target)
    );

    const key = [
      nodes.map((node) => node.id).join(),
      pairs.map((link) => `${link.source}>${link.target}`).join(),
    ].join("|");
    if (key === structure) return redraw();
    structure = key;

    links = pairs.map((link) => ({
      source: byId.get(link.source)!,
      target: byId.get(link.target)!,
    }));
    neighbours = new Map(nodes.map((node) => [node.id, new Set<string>()]));
    for (const link of links) {
      neighbours.get(link.source.id)!.add(link.target.id);
      neighbours.get(link.target.id)!.add(link.source.id);
    }
    if (hovered && !byId.has(hovered.id)) hovered = null;

    // A new note starts next to a note it is linked with, if that one is
    // already placed, so it doesn't fly in from the middle.
    for (const node of nodes) {
      if (node.x !== undefined) continue;
      for (const id of neighbours.get(node.id)!) {
        const placed = byId.get(id)!;
        if (placed.x === undefined) continue;
        node.x = placed.x + (Math.random() - 0.5) * 40;
        node.y = placed.y! + (Math.random() - 0.5) * 40;
        break;
      }
    }

    const first = known.size === 0;
    if (first) startGroupsApart();
    simulation?.stop();
    simulation = forceSimulation<Node, Link>(nodes)
      .force(
        "link",
        forceLink<Node, Link>(links).distance(LINK_LENGTH).strength(0.6)
      )
      .force("charge", forceManyBody<Node>().strength(-360).distanceMax(700))
      // A gentle pull to the middle keeps unlinked notes from drifting away.
      .force("x", forceX<Node>().strength(0.06))
      .force("y", forceY<Node>().strength(0.08))
      .force(
        "collide",
        forceCollide<Node>((node) => radiusOf(node) + 20)
      )
      .on("tick", redraw);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (first || still) {
      // Lay the graph out before it's shown, so it appears settled.
      simulation.stop();
      simulation.tick(first ? 200 : 120);
      if (first) {
        moveLeavesOutside();
        simulation.alpha(0.3).tick(150);
        needsFit = true;
      }
      redraw();
    } else {
      simulation.alpha(0.5).restart();
    }
  };

  /**
   * Starting positions for the first layout. Each group of linked notes
   * starts as its own small ring, with the groups spread around a circle
   * (largest first), so two groups can't settle tangled in each other.
   */
  const startGroupsApart = () => {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const grouped = new Set<Node>();
    const groups: Node[][] = [];
    for (const start of nodes) {
      if (grouped.has(start)) continue;
      const group: Node[] = [];
      const queue = [start];
      grouped.add(start);
      while (queue.length) {
        const node = queue.pop()!;
        group.push(node);
        for (const id of neighbours.get(node.id)!) {
          const next = byId.get(id)!;
          if (grouped.has(next)) continue;
          grouped.add(next);
          queue.push(next);
        }
      }
      groups.push(group);
    }
    groups.sort((a, b) => b.length - a.length);

    const spread = groups.length > 1 ? 60 * Math.sqrt(nodes.length) : 0;
    groups.forEach((group, index) => {
      const angle = (2 * Math.PI * index) / groups.length;
      const ring = group.length > 1 ? 30 : 0;
      group.forEach((node, place) => {
        const turn = (2 * Math.PI * place) / group.length;
        node.x = spread * Math.cos(angle) + ring * Math.cos(turn);
        node.y = spread * Math.sin(angle) + ring * Math.sin(turn);
      });
    });
  };

  /**
   * A note with a single link can settle in the middle of the group it is
   * linked to, on top of the lines there. Puts each one on the far side of
   * its neighbour instead, away from that neighbour's other links.
   */
  const moveLeavesOutside = () => {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    for (const leaf of nodes) {
      const linked = neighbours.get(leaf.id)!;
      if (linked.size !== 1) continue;
      const [neighbour] = [...linked].map((id) => byId.get(id)!);
      const others = [...neighbours.get(neighbour.id)!]
        .filter((id) => id !== leaf.id)
        .map((id) => byId.get(id)!);
      if (!others.length) continue;
      const dx =
        neighbour.x! - others.reduce((sum, node) => sum + node.x!, 0) / others.length;
      const dy =
        neighbour.y! - others.reduce((sum, node) => sum + node.y!, 0) / others.length;
      const length = Math.hypot(dx, dy) || 1;
      leaf.x = neighbour.x! + (dx / length) * LINK_LENGTH;
      leaf.y = neighbour.y! + (dy / length) * LINK_LENGTH;
    }
  };

  // --- Pointer input ---

  const pointers = new Map<number, { x: number; y: number }>();
  let press: {
    node: Node | null;
    x: number;
    y: number;
    moved: boolean;
  } | null = null;
  let pinch: { distance: number; x: number; y: number } | null = null;

  const position = (event: PointerEvent | WheelEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const pinchState = () => {
    const [a, b] = [...pointers.values()];
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    };
  };

  const release = (node: Node | null) => {
    if (!node) return;
    node.fx = null;
    node.fy = null;
    simulation?.alphaTarget(0);
  };

  const setHovered = (node: Node | null) => {
    if (node === hovered) return;
    hovered = node;
    canvas.style.cursor = node ? "pointer" : "";
    redraw();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    stopGlide();
    const point = position(event);
    pointers.set(event.pointerId, point);
    canvas.setPointerCapture(event.pointerId);

    if (pointers.size === 2) {
      // A second finger: stop dragging and start pinching.
      release(press?.node ?? null);
      press = null;
      setHovered(null);
      pinch = pinchState();
    } else if (pointers.size === 1) {
      const node = nodeAt(point.x, point.y);
      press = { node, ...point, moved: false };
      // Touch has no hover, so a pressed note is the highlighted one.
      setHovered(node);
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    const point = position(event);
    const last = pointers.get(event.pointerId);
    if (!last) {
      if (event.pointerType === "mouse") setHovered(nodeAt(point.x, point.y));
      return;
    }
    pointers.set(event.pointerId, point);

    if (pinch && pointers.size >= 2) {
      const next = pinchState();
      view = { ...view, x: view.x + next.x - pinch.x, y: view.y + next.y - pinch.y };
      zoomAt(next.distance / pinch.distance, next.x, next.y);
      pinch = next;
      return;
    }
    if (!press) return;
    if (
      !press.moved &&
      Math.hypot(point.x - press.x, point.y - press.y) < DRAG_START
    ) {
      return;
    }
    press.moved = true;

    if (press.node) {
      const at = toGraph(point.x, point.y);
      press.node.fx = at.x;
      press.node.fy = at.y;
      simulation?.alphaTarget(0.3).restart();
    } else {
      view = {
        ...view,
        x: view.x + point.x - last.x,
        y: view.y + point.y - last.y,
      };
      canvas.style.cursor = "grabbing";
      redraw();
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size < 2) pinch = null;
    const pressed = press;
    if (!pressed || pointers.size > 0) return;
    press = null;
    release(pressed.node);

    if (event.type === "pointerup" && pressed.node && !pressed.moved) {
      onOpen(pressed.node.id, event.metaKey || event.ctrlKey);
    }
    const point = position(event);
    setHovered(event.pointerType === "mouse" ? nodeAt(point.x, point.y) : null);
    if (!hovered) canvas.style.cursor = "";
  };

  const onPointerLeave = () => {
    if (!press) setHovered(null);
  };

  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    const point = position(event);
    // A trackpad pinch arrives as a wheel event with ctrlKey and small steps.
    const speed = event.ctrlKey ? 0.01 : event.deltaMode === 1 ? 0.05 : 0.0015;
    zoomAt(Math.exp(-event.deltaY * speed), point.x, point.y);
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  // --- Size ---

  const resize = new ResizeObserver(() => {
    const ratio = window.devicePixelRatio || 1;
    // The layout size, which a CSS transform on a parent (a dialog that is
    // still animating open) doesn't change.
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    // Resizing clears the canvas, so paint now rather than a frame later.
    cancelAnimationFrame(frame);
    draw();
  });
  resize.observe(canvas);

  // Switching between light and dark changes the class on <html>; the
  // colours on the canvas are re-read from the new theme.
  const theme = new MutationObserver(() => {
    colors = readColors();
    redraw();
  });
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  return {
    setGraph,
    fit: () => fit(),
    // Pressing again mid-glide zooms on from where the glide was heading.
    zoomBy: (factor: number) => glideTo(zoomed(target ?? view, factor)),
    destroy: () => {
      simulation?.stop();
      stopGlide();
      resize.disconnect();
      theme.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
    },
  };
};

export type GraphRenderer = ReturnType<typeof createGraphRenderer>;
