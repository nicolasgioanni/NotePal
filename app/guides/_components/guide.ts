import { Children, isValidElement, type ReactNode } from "react";
import type { Shot } from "./screenshot";

// What a guide is, and the categories the hub groups them under. The guides
// themselves are in ../_content, one file each.

export const CATEGORIES = [
  {
    id: "get-started",
    title: "Get started",
    description: "Open NotePal for the first time and find your way around.",
  },
  {
    id: "notes",
    title: "Notes",
    description: "Write notes, keep them in folders, and bring them in or take them out.",
  },
  {
    id: "study",
    title: "Study",
    description: "Turn notes into flashcards and quizzes, and practise with them.",
  },
  {
    id: "notepal-ai",
    title: "NotePal AI",
    description: "Ask questions about your notes and have notes, decks and quizzes made for you.",
  },
  {
    id: "share-and-connect",
    title: "Share and connect",
    description: "Publish a page to the web, or use your notes from other apps.",
  },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export type Guide = {
  /** The guide's address: /guides/{slug}. */
  slug: string;
  title: string;
  /** One or two sentences: the line under the title, and on the hub. */
  summary: string;
  category: CategoryId;
  /** The screenshot shown next to the guide on the hub. */
  cover: Shot;
  /** Slugs of the guides linked at the end. */
  related: string[];
  /** The text, built from the docs' blocks (H2, Steps, Callout). */
  body: ReactNode;
};

export const categoryOf = (guide: Guide) =>
  CATEGORIES.find((category) => category.id === guide.category)!;

/** The words written in a guide's body, whatever blocks they are inside. */
const countWords = (node: ReactNode): number => {
  if (typeof node === "string") return node.split(/\s+/).filter(Boolean).length;
  if (typeof node === "number") return 1;
  if (Array.isArray(node)) {
    return node.reduce<number>((total, child) => total + countWords(child), 0);
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return Children.toArray(node.props.children).reduce<number>(
      (total, child) => total + countWords(child),
      0
    );
  }
  return 0;
};

/** "3 min read": the body's length at 200 words a minute. */
export const minutesToRead = (guide: Guide) =>
  Math.max(1, Math.round(countWords(guide.body) / 200));
