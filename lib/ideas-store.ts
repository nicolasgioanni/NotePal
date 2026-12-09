import "server-only";

import { adminDb } from "@/lib/firebase-admin";
import { currentUser } from "@/lib/auth";
import { isIdeaStatus, type Idea, type IdeaViewer } from "@/lib/ideas";

// Feature requests, stored outside users/{uid} because everyone sees them:
//
//   featureRequests/{id}
//     title, description, status, voteCount, authorId, authorName,
//     createdAt, updatedAt, hidden, mergedInto?
//   featureRequests/{id}/votes/{userId}
//     createdAt
//
// Both are closed to the browser in firestore.rules. Server actions write
// them (db/firebase/ideas.ts) and the page reads them here, through the
// Admin SDK, and only the fields of `Idea` are sent to the browser.
//
// When an account is deleted (demo accounts are after 24 hours, see
// lib/demo.ts) its ideas and votes are kept on purpose: the page shows only
// the first name saved on the idea (`authorName`), so nothing needs the
// users/{uid} document, and removing votes would make counts drop for no
// reason anyone can see. `authorId` and the vote ids then point at a user
// that no longer exists, and they never leave the server.

/** The most ideas the page loads. Sorting, filtering and search are done in the browser. */
const MAX_IDEAS = 500;

export const ideasRef = () => adminDb().collection("featureRequests");

export const voteRef = (ideaId: string, userId: string) =>
  ideasRef().doc(ideaId).collection("votes").doc(userId);

/** The emails in ADMIN_EMAILS (comma-separated), lowercased. */
const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

/**
 * Whether this email may moderate ideas. The email comes from the signed
 * session, so it is the one the person signed in with. Demo accounts have
 * no email and are never admins.
 */
export const isAdminEmail = (email?: string | null) =>
  !!email && adminEmails().includes(email.trim().toLowerCase());

/** The signed-in user, with whether they are an admin; null when signed out. */
export const ideaUser = async () => {
  const user = await currentUser();
  if (!user?.id) return null;
  return {
    id: user.id,
    name: user.name ?? null,
    isDemo: !!user.isDemo,
    isAdmin: isAdminEmail(user.email),
  };
};

export type IdeaUser = NonNullable<Awaited<ReturnType<typeof ideaUser>>>;

/** The name shown next to an idea: a first name, and never an email. */
export const authorNameOf = (user: IdeaUser) => {
  if (user.isDemo) return "Demo user";
  const first = (user.name ?? "").trim().split(/\s+/)[0] ?? "";
  return first && !first.includes("@") ? first.slice(0, 30) : "NotePal user";
};

const millis = (value: unknown) =>
  (value as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;

/** A stored idea as the page shows it: only the public fields. */
export const toIdea = (
  id: string,
  data: FirebaseFirestore.DocumentData,
  voted: boolean,
  isAdmin: boolean
): Idea => ({
  id,
  title: String(data.title ?? ""),
  description: String(data.description ?? ""),
  status: isIdeaStatus(data.status) ? data.status : "open",
  voteCount: Math.max(0, Number(data.voteCount) || 0),
  author: String(data.authorName ?? "NotePal user"),
  createdAt: millis(data.createdAt),
  voted,
  ...(isAdmin && data.hidden === true && { hidden: true }),
});

/**
 * The ideas for the page, newest first, with whether this user has upvoted
 * each. Hidden ideas are only included for admins.
 */
export async function listIdeas(user: IdeaUser | null): Promise<Idea[]> {
  const isAdmin = !!user?.isAdmin;
  const all = await ideasRef()
    .orderBy("createdAt", "desc")
    .limit(MAX_IDEAS)
    .get();
  const docs = all.docs.filter((doc) => isAdmin || doc.data().hidden !== true);

  // One batched read of this user's vote on each idea (no index needed).
  const votes =
    user && docs.length > 0
      ? await adminDb().getAll(...docs.map((doc) => voteRef(doc.id, user.id)))
      : [];

  return docs.map((doc, index) =>
    toIdea(doc.id, doc.data(), votes[index]?.exists ?? false, isAdmin)
  );
}

export const viewerOf = (user: IdeaUser | null): IdeaViewer => ({
  signedIn: !!user,
  isAdmin: !!user?.isAdmin,
});

/**
 * Starter ideas for an empty page, added once by an admin with the "Add
 * starter ideas" button (see seedIdeas in db/firebase/ideas.ts). They start
 * with no votes and are posted as "NotePal".
 */
export const STARTER_IDEAS: { title: string; description: string }[] = [
  {
    title: "Spaced repetition for flashcards",
    description:
      "Schedule each card by how well I knew it last time, and show a list of the cards due today.",
  },
  {
    title: "Share a note with another person for editing",
    description:
      "Invite someone by email so that we can both edit the same note. Publishing to the web is read-only.",
  },
  {
    title: "Import flashcards from Anki or a CSV file",
    description:
      "Upload an .apkg or .csv file and get a deck with the same fronts and backs.",
  },
  {
    title: "Timed quizzes",
    description:
      "Set a time limit for a quiz and show a countdown while taking it, like an exam.",
  },
  {
    title: "Handwriting and drawing blocks in notes",
    description:
      "A block where I can draw a diagram or write a formula with a pen or a finger.",
  },
  {
    title: "Reminders to study",
    description:
      "An email or a browser notification on the days I choose, so that I keep my study streak.",
  },
];
