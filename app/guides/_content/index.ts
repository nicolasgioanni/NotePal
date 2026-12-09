import { CATEGORIES, type CategoryId, type Guide } from "../_components/guide";
import { askNotepalAi } from "./ask-notepal-ai";
import { connectOtherApps } from "./connect-other-apps";
import { flashcards } from "./flashcards";
import { getStarted } from "./get-started";
import { importAndExportNotes } from "./import-and-export-notes";
import { lectureNotes } from "./lecture-notes";
import { organizeNotes } from "./organize-notes";
import { publishToTheWeb } from "./publish-to-the-web";
import { quizzes } from "./quizzes";
import { writeAndFormatNotes } from "./write-and-format-notes";

/**
 * Every guide, in the order the hub lists them inside each category. To add
 * one: write its file in this folder and add it here.
 */
export const GUIDES: Guide[] = [
  getStarted,
  writeAndFormatNotes,
  organizeNotes,
  importAndExportNotes,
  lectureNotes,
  flashcards,
  quizzes,
  askNotepalAi,
  publishToTheWeb,
  connectOtherApps,
];

export const findGuide = (slug: string) =>
  GUIDES.find((guide) => guide.slug === slug);

export const guidesIn = (category: CategoryId) =>
  GUIDES.filter((guide) => guide.category === category);

/** The categories that have guides, each with its guides. */
export const GUIDES_BY_CATEGORY = CATEGORIES.map((category) => ({
  category,
  guides: guidesIn(category.id),
})).filter(({ guides }) => guides.length > 0);
