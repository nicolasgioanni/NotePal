import * as z from "zod";

// Feature requests ("ideas"): the public page at /ideas. This file is the
// part shared by the browser and the server: the shapes, the input rules and
// the keyword match that suggests duplicates. The data itself is read and
// written on the server only (lib/ideas-store.ts, db/firebase/ideas.ts).

export const IDEA_STATUSES = [
  "open",
  "planned",
  "in_progress",
  "done",
  "declined",
] as const;

export type IdeaStatus = (typeof IDEA_STATUSES)[number];

export const STATUS_LABELS: Record<IdeaStatus, string> = {
  open: "Open",
  planned: "Planned",
  in_progress: "In progress",
  done: "Done",
  declined: "Declined",
};

export const isIdeaStatus = (value: unknown): value is IdeaStatus =>
  typeof value === "string" &&
  (IDEA_STATUSES as readonly string[]).includes(value);

/**
 * An idea as the page shows it. These are the only fields that leave the
 * server: no email and no user id, and the author is a first name at most.
 */
export interface Idea {
  id: string;
  title: string;
  description: string;
  status: IdeaStatus;
  voteCount: number;
  /** A first name, "Demo user", "NotePal user" or "NotePal". */
  author: string;
  /** Milliseconds since the epoch. */
  createdAt: number;
  /** Whether the person looking at the page has upvoted it. */
  voted: boolean;
  /** Only ever true for admins: everyone else isn't sent hidden ideas. */
  hidden?: boolean;
}

/** What the page knows about the person looking at it. */
export interface IdeaViewer {
  signedIn: boolean;
  isAdmin: boolean;
}

export const TITLE_MIN = 5;
export const TITLE_MAX = 80;
export const DESCRIPTION_MAX = 1000;

/** Line breaks are kept in the description; runs of blank lines are not. */
const tidy = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export const ideaSchema = z.object({
  title: z
    .string()
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .min(TITLE_MIN, `The title needs at least ${TITLE_MIN} characters.`)
        .max(TITLE_MAX, `The title can be up to ${TITLE_MAX} characters.`)
    ),
  description: z
    .string()
    .transform(tidy)
    .pipe(
      z
        .string()
        .max(
          DESCRIPTION_MAX,
          `The description can be up to ${DESCRIPTION_MAX.toLocaleString("en-US")} characters.`
        )
    ),
});

export type IdeaInput = z.infer<typeof ideaSchema>;

const LINK = /(?:https?:\/\/|www\.)\S+/gi;
const HAS_LINK = /(?:https?:\/\/|www\.)\S/i;

const letters = (text: string) => (text.match(/\p{L}/gu) ?? []).length;

/**
 * A basic spam guard, run on trimmed input. Returns what is wrong, or null.
 * It rejects text that is only links, has many links, or mostly repeats
 * itself.
 */
export const spamProblem = ({ title, description }: IdeaInput) => {
  if (HAS_LINK.test(title)) return "Leave links out of the title.";
  if (letters(title) < 3) return "Write the title in words.";

  const links = description.match(LINK) ?? [];
  if (links.length > 2) return "Use at most two links in the description.";
  if (links.length > 0 && letters(description.replace(LINK, "")) < 10) {
    return "Describe the idea in words, not only with a link.";
  }

  const text = `${title} ${description}`;
  if (/(.)\1{9,}/u.test(text)) return "This text repeats itself too much.";
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length >= 8 && new Set(words).size / words.length < 0.4) {
    return "This text repeats itself too much.";
  }
  return null;
};

// Words too common to say anything about what an idea is about.
const STOP_WORDS = new Set(
  "a an and are as at be but by can for from has have how in into is it its let make more my new not of on or so that the their them then there this to up use when with you your add able allow support option feature notepal".split(
    " "
  )
);

const keywords = (text: string) => [
  ...new Set(
    (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
      (word) => word.length >= 3 && !STOP_WORDS.has(word)
    )
  ),
];

/** The same word, or one that starts with the other ("quiz" and "quizzes"). */
const alike = (a: string, b: string) =>
  a === b ||
  (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

/**
 * Ideas that look like the title being typed: a keyword match over titles
 * (and, with less weight, descriptions). The best few, most alike first.
 */
export const similarIdeas = (title: string, ideas: Idea[], limit = 3) => {
  const wanted = keywords(title);
  if (wanted.length === 0) return [];
  // One shared word is enough for a one-word title, otherwise two.
  const needed = Math.min(2, wanted.length);

  return ideas
    .filter((idea) => !idea.hidden)
    .map((idea) => {
      const inTitle = keywords(idea.title);
      const inText = keywords(idea.description);
      let matched = 0;
      let score = 0;
      for (const word of wanted) {
        if (inTitle.some((other) => alike(word, other))) {
          matched++;
          score += 2;
        } else if (inText.some((other) => alike(word, other))) {
          matched++;
          score += 1;
        }
      }
      return { idea, matched, score };
    })
    .filter(({ matched }) => matched >= needed)
    .sort((a, b) => b.score - a.score || b.idea.voteCount - a.idea.voteCount)
    .slice(0, limit)
    .map(({ idea }) => idea);
};
