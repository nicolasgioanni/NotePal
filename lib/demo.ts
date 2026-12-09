import "server-only";

import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { clientIp } from "@/lib/ratelimit";
import { utcDay } from "@/lib/usage-config";
import { deletePublishedPagesOf } from "@/lib/published";
import { deleteUserKeys } from "@/lib/ai/byok";
import { deleteApiKeysOf } from "@/lib/api-keys";
import { deleteOAuthOf } from "@/lib/oauth/tokens";
import {
  DEMO_NAME,
  demoEditChat,
  demoFlashcardDeck,
  demoFolders,
  demoNotes,
  demoQuiz,
  demoQuizAttempts,
  demoSkills,
  demoStudyActivity,
} from "@/lib/demo-content";
import { NEW_GETTING_STARTED } from "@/lib/getting-started";
import { buildHunks } from "@/lib/ai-chat/note-edit";
import { gradeAnswer, optionsFor, toUserAnswer } from "@/lib/quiz";
import type { NoteEdit, Question } from "@/models/types";

// One-click demo accounts, so visitors can try NotePal without signing up.
// Each visitor gets their own throwaway account (nobody can see or overwrite
// anyone else's demo), which is deleted 24 hours after it was created.

export const DEMO_LIFETIME_MS = 24 * 60 * 60 * 1000;

// Demo accounts are deleted, so how many were made is kept separately, one
// document per UTC day:
//
//   demoStats/{YYYY-MM-DD}
//     starts    demo accounts made that day
//     visitors  one key per visitor who made any (its length is the number
//               of different visitors)
//
// Read it in the Firebase console. The browser can't: firestore.rules close
// every collection but users/{uid}.

/**
 * Tells one visitor from another within a day, so someone who makes several
 * demo accounts is counted once. A hash of their IP and browser with the day
 * and a server secret: it can't be turned back into an IP, and the same
 * visitor gets a different key the next day.
 */
const visitorKey = (headers: Headers, day: string) =>
  createHash("sha256")
    .update(
      [
        process.env.AUTH_SECRET,
        day,
        clientIp(headers),
        headers.get("user-agent"),
      ].join("|")
    )
    .digest("hex")
    .slice(0, 16);

/**
 * Creates a demo user with sample content and returns it for Auth.js.
 * `headers` are the sign-in request's, for the day's count of visitors.
 */
export async function createDemoUser(headers: Headers) {
  const db = adminDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + DEMO_LIFETIME_MS);

  const user = db.collection("users").doc();
  const batch = db.batch();

  // Same shape as users created by the Auth.js Firestore adapter, plus the
  // demo flags. A name is set, so onboarding is skipped.
  batch.set(user, {
    name: DEMO_NAME,
    email: null,
    emailVerified: null,
    image: null,
    isDemo: true,
    demoExpiresAt: expiresAt,
    gettingStarted: NEW_GETTING_STARTED,
  });

  // Favorites and "recently visited" start with a few items in them. The
  // favorites keep the order they're listed in.
  let favorites = 0;
  const itemState = (item: { favorite?: boolean; openedMinutesAgo?: number }) => ({
    ...(item.favorite && { favoritedAt: now.getTime() + favorites++ }),
    ...(item.openedMinutesAgo !== undefined && {
      lastOpenedAt: now.getTime() - item.openedMinutesAgo * 60 * 1000,
    }),
  });

  const folderIds: Record<string, string> = {};
  for (const folder of demoFolders) {
    const ref = user.collection("folders").doc();
    folderIds[folder.key] = ref.id;
    batch.set(ref, {
      title: folder.title,
      icon: folder.icon,
      userId: user.id,
      parentFolderId: null,
      createdAt: now,
    });
  }

  // Ids first, so notes can link to each other: "(note:Title)" in the demo
  // Markdown becomes the URL of the note with that title.
  const noteRefs = demoNotes.map(() => user.collection("documents").doc());
  const noteUrl = (title: string) => {
    const index = demoNotes.findIndex((note) => note.title === title);
    return index === -1 ? "" : `/documents/${noteRefs[index].id}`;
  };

  const noteMarkdown = demoNotes.map((note) =>
    note.markdown.replace(
      /\(note:([^)]+)\)/g,
      (_match, title: string) => `(${noteUrl(title)})`
    )
  );

  demoNotes.forEach((note, index) => {
    batch.set(noteRefs[index], {
      title: note.title,
      ...(note.icon && { icon: note.icon }),
      userId: user.id,
      parentFolderId: note.folder ? folderIds[note.folder] : null,
      markdown: noteMarkdown[index],
      // Stagger the timestamps so the notes keep this order.
      createdAt: new Date(now.getTime() + index),
      ...(note.trashed && { deletedAt: now }),
      ...itemState(note),
    });
  });

  // A chat with an edit proposed by NotePal AI, not yet accepted. The hunks
  // are built from the note the same way the chat's edit_note tool does.
  const edited = demoNotes.findIndex((note) => note.title === demoEditChat.note);
  const proposal =
    edited === -1 ? null : buildHunks(noteMarkdown[edited], demoEditChat.edits);
  if (proposal && "hunks" in proposal) {
    const source = {
      type: "document" as const,
      id: noteRefs[edited].id,
      title: demoEditChat.note,
    };
    const asked = new Date(now.getTime() - demoEditChat.minutesAgo * 60_000);
    const answered = new Date(asked.getTime() + 8_000);
    const chat = user.collection("chats").doc();
    batch.set(chat, {
      title: demoEditChat.title,
      titlePending: false,
      userId: user.id,
      createdAt: asked,
      updatedAt: answered,
    });
    batch.set(chat.collection("messages").doc(), {
      role: "user",
      content: demoEditChat.question,
      attachments: [source],
      createdAt: asked,
    });
    const edit: NoteEdit = {
      id: crypto.randomUUID(),
      noteId: source.id,
      title: source.title,
      summary: demoEditChat.summary,
      hunks: proposal.hunks,
      status: "pending",
    };
    batch.set(chat.collection("messages").doc(), {
      role: "assistant",
      content: demoEditChat.answer.replace(
        "NOTE",
        `[${source.title}](notepal://document/${source.id})`
      ),
      sources: [source],
      edits: [edit],
      createdAt: answered,
    });
  }

  demoSkills.forEach((skill) =>
    batch.set(user.collection("skills").doc(), {
      ...skill,
      createdAt: now,
      updatedAt: now,
    })
  );

  batch.set(user.collection("flashcard-decks").doc(), {
    title: demoFlashcardDeck.title,
    userId: user.id,
    parentFolderId: null,
    createdAt: now,
    ...itemState(demoFlashcardDeck),
    flashcards: demoFlashcardDeck.flashcards.map((card) => ({
      id: crypto.randomUUID(),
      ...card,
    })),
  });

  const quiz = user.collection("quizzes").doc();
  const sourceNote =
    noteRefs[demoNotes.findIndex((note) => note.title === demoQuiz.sourceNote)];
  const questions: Question[] = demoQuiz.questions.map((question) => ({
    id: crypto.randomUUID(),
    ...question,
  }));
  batch.set(quiz, {
    title: demoQuiz.title,
    userId: user.id,
    parentFolderId: null,
    createdAt: now,
    ...itemState(demoQuiz),
    version: 0,
    questions,
    // The demo quiz is about the Photosynthesis note, so "Explain" reads it.
    ...(sourceNote && { sourceDocumentId: sourceNote.id }),
  });

  // Past attempts, graded the way the app grades them (the AI-graded short
  // answer comes with its grade and feedback).
  const asked = questions.map((question) => {
    const options = optionsFor(question);
    return options.length ? { ...question, options } : question;
  });
  for (const attempt of demoQuizAttempts) {
    const finished = new Date(now.getTime() - attempt.daysAgo * 86_400_000);
    batch.set(user.collection("quiz-results").doc(), {
      quizId: quiz.id,
      userId: user.id,
      questions: asked,
      userAnswers: asked.map((question, index) => {
        const { grade, feedback, ...response } = attempt.answers[index];
        return (
          gradeAnswer(question, response) ??
          toUserAnswer(question, response, grade ?? "incorrect", feedback)
        );
      }),
      dateCreated: finished,
      timeStarted: new Date(finished.getTime() - attempt.minutes * 60_000),
    });
  }

  // Flashcard study per day (see db/firebase/activity.ts). The visitor's
  // time zone isn't known here, so these are UTC days.
  for (const day of demoStudyActivity) {
    const date = new Date(now.getTime() - day.daysAgo * 86_400_000);
    batch.set(
      user.collection("activity").doc(date.toISOString().slice(0, 10)),
      { cards: day.cards }
    );
  }

  // In the same batch, so a demo is counted exactly when its account is made.
  const day = utcDay(now);
  batch.set(
    db.collection("demoStats").doc(day),
    {
      starts: FieldValue.increment(1),
      visitors: FieldValue.arrayUnion(visitorKey(headers, day)),
    },
    { merge: true }
  );

  await batch.commit();
  return { id: user.id, name: DEMO_NAME, demoExpiresAt: expiresAt.getTime() };
}

/**
 * Deletes a few expired demo accounts: their Firestore data (including
 * subcollections and published pages) and the Firebase Auth record created
 * when they signed in.
 * Runs after each new demo sign-in, so cleanup keeps pace with creation
 * without needing a cron job.
 */
export async function deleteExpiredDemoUsers(limit = 10) {
  const expired = await adminDb()
    .collection("users")
    .where("demoExpiresAt", "<", new Date())
    .limit(limit)
    .get();
  if (expired.empty) return;

  await deleteUserData(expired.docs.map((doc) => doc.id));
}

/**
 * Deletes users' Firestore data (users/{uid} and every subcollection) and
 * their Firebase Auth records. Also used when someone deletes their own
 * account from the settings dialog.
 */
export async function deleteUserData(userIds: string[]) {
  const db = adminDb();
  // Published pages live outside users/{uid}, so recursiveDelete misses them.
  await Promise.all(userIds.map((id) => deletePublishedPagesOf(id)));
  // So do the API keys users saved (userSecrets/{uid}).
  await deleteUserKeys(userIds);
  // And API keys (apiKeys/{hash}).
  await deleteApiKeysOf(userIds);
  // And the apps they connected: OAuth grants, tokens and codes.
  await deleteOAuthOf(userIds);
  await Promise.all(
    userIds.map((id) => db.recursiveDelete(db.collection("users").doc(id)))
  );
  await adminAuth()
    .deleteUsers(userIds)
    .catch((error) => console.error("Deleting auth users failed:", error));
}
