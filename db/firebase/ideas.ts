"use server";

import { headers } from "next/headers";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import {
  ideaSchema,
  isIdeaStatus,
  spamProblem,
  type Idea,
  type IdeaInput,
  type IdeaStatus,
  type IdeaViewer,
} from "@/lib/ideas";
import {
  STARTER_IDEAS,
  authorNameOf,
  ideaUser,
  ideasRef,
  listIdeas,
  toIdea,
  viewerOf,
  voteRef,
} from "@/lib/ideas-store";
import { clientIp, limitBy, type LimitName } from "@/lib/ratelimit";

// Feature requests (the public page at /ideas). The browser can't read or
// write these collections (see firestore.rules), so everything goes through
// the actions here: each checks the session, validates its input with zod
// and copies only the fields it expects.
//
// Problems the person can act on (not signed in, invalid text, a rate
// limit) are returned as `{ error }` rather than thrown, because the message
// of a thrown error doesn't reach the browser in production.

type Failed = { error: string };

const ID = /^[A-Za-z0-9]{20}$/;
const validId = (id: unknown): id is string =>
  typeof id === "string" && ID.test(id);

const NOT_ALLOWED: Failed = { error: "Only an admin can do this." };
const NOT_FOUND: Failed = { error: "This idea no longer exists." };

/** The signed-in admin, or null. */
const admin = async () => {
  const user = await ideaUser();
  return user?.isAdmin ? user : null;
};

/** True when `id` has used up `name` for now. */
const overLimit = async (name: LimitName, id: string) => {
  const result = await limitBy(name, id);
  return !!result && !result.success;
};

/** Trimmed, validated input, or what is wrong with it. */
const parseIdea = (input: unknown): IdeaInput | Failed => {
  const parsed = ideaSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const problem = spamProblem(parsed.data);
  return problem ? { error: problem } : parsed.data;
};

/** The ideas as the person asking may see them. Works signed out. */
export const getIdeas = async (): Promise<{
  ideas: Idea[];
  viewer: IdeaViewer;
}> => {
  const user = await ideaUser();
  return { ideas: await listIdeas(user), viewer: viewerOf(user) };
};

/** Posts an idea. It starts with its author's own vote. */
export const submitIdea = async (
  input: IdeaInput
): Promise<{ idea: Idea } | Failed> => {
  const user = await ideaUser();
  if (!user) return { error: "Sign in to submit an idea." };

  const idea = parseIdea(input);
  if ("error" in idea) return idea;

  if (await overLimit("ideaIp", clientIp(await headers()))) {
    return {
      error: "Too many ideas were posted from this network today. Try again tomorrow.",
    };
  }
  if (await overLimit("ideaUser", user.id)) {
    return { error: "You can post 5 ideas a day. Try again tomorrow." };
  }

  const ref = ideasRef().doc();
  const now = new Date();
  const data = {
    ...idea,
    status: "open" satisfies IdeaStatus,
    voteCount: 1,
    authorId: user.id,
    authorName: authorNameOf(user),
    createdAt: now,
    updatedAt: now,
    hidden: false,
  };
  const batch = adminDb().batch();
  batch.create(ref, data);
  batch.create(voteRef(ref.id, user.id), { createdAt: now });
  await batch.commit();

  return {
    idea: {
      id: ref.id,
      title: data.title,
      description: data.description,
      status: "open",
      voteCount: 1,
      author: data.authorName,
      createdAt: now.getTime(),
      voted: true,
    },
  };
};

/**
 * Adds or removes the signed-in user's vote. One vote per user per idea:
 * the vote is a document named after the user, and the count changes in the
 * same transaction, only when that document is created or deleted.
 */
export const setIdeaVote = async (
  id: string,
  voted: boolean
): Promise<{ voteCount: number; voted: boolean } | Failed> => {
  const user = await ideaUser();
  if (!user) return { error: "Sign in to vote." };
  if (!validId(id)) return NOT_FOUND;
  if (await overLimit("ideaVote", user.id)) {
    return { error: "You've reached today's limit for votes. Try again tomorrow." };
  }

  const ideaRef = ideasRef().doc(id);
  const vote = voteRef(id, user.id);

  return adminDb().runTransaction(async (tx) => {
    const [idea, existing] = await tx.getAll(ideaRef, vote);
    const data = idea.data();
    if (!data || (data.hidden === true && !user.isAdmin)) return NOT_FOUND;

    const count = Math.max(0, Number(data.voteCount) || 0);
    if (voted === existing.exists) return { voteCount: count, voted };

    if (voted) tx.create(vote, { createdAt: new Date() });
    else tx.delete(vote);
    const voteCount = Math.max(0, count + (voted ? 1 : -1));
    tx.update(ideaRef, { voteCount });
    return { voteCount, voted };
  });
};

// --- Moderation: admins only (ADMIN_EMAILS, see lib/ideas-store.ts) ---

/** Changes one idea, if it exists. */
const patchIdea = async (
  id: string,
  patch: Record<string, unknown>
): Promise<{ ok: true } | Failed> => {
  if (!(await admin())) return NOT_ALLOWED;
  if (!validId(id)) return NOT_FOUND;
  const ref = ideasRef().doc(id);
  if (!(await ref.get()).exists) return NOT_FOUND;
  await ref.update({ ...patch, updatedAt: new Date() });
  return { ok: true };
};

export const setIdeaStatus = async (id: string, status: IdeaStatus) =>
  isIdeaStatus(status)
    ? patchIdea(id, { status })
    : ({ error: "Unknown status." } satisfies Failed);

/** Hidden ideas are only sent to admins. */
export const setIdeaHidden = async (id: string, hidden: boolean) =>
  patchIdea(id, { hidden: hidden === true });

export const editIdea = async (id: string, input: IdeaInput) => {
  const parsed = ideaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the form.",
    } satisfies Failed;
  }
  return patchIdea(id, parsed.data);
};

/** A transaction can write 500 documents; this leaves room for the two ideas. */
const MAX_MERGED_VOTES = 450;

/**
 * Merges a duplicate into another idea: everyone who voted for the
 * duplicate and not yet for the target gets a vote on the target, and the
 * duplicate is hidden (it keeps its own votes, so unhiding it undoes
 * nothing but the hiding).
 */
export const mergeIdea = async (
  duplicateId: string,
  targetId: string
): Promise<{ ok: true } | Failed> => {
  if (!(await admin())) return NOT_ALLOWED;
  if (!validId(duplicateId) || !validId(targetId)) return NOT_FOUND;
  if (duplicateId === targetId) {
    return { error: "Choose a different idea to merge into." };
  }

  const duplicate = ideasRef().doc(duplicateId);
  const target = ideasRef().doc(targetId);

  return adminDb().runTransaction(async (tx) => {
    const [from, to] = await tx.getAll(duplicate, target);
    if (!from.exists || !to.exists) return NOT_FOUND;

    const votes = await tx.get(duplicate.collection("votes"));
    if (votes.size > MAX_MERGED_VOTES) {
      return { error: "This idea has too many votes to merge at once." };
    }
    const already =
      votes.size > 0
        ? await tx.getAll(
            ...votes.docs.map((vote) => target.collection("votes").doc(vote.id))
          )
        : [];
    const moved = already.filter((vote) => !vote.exists);

    const now = new Date();
    for (const vote of moved) tx.create(vote.ref, { createdAt: now });
    tx.update(target, {
      voteCount: FieldValue.increment(moved.length),
      updatedAt: now,
    });
    tx.update(duplicate, { hidden: true, mergedInto: targetId, updatedAt: now });
    return { ok: true as const };
  });
};

/** Adds the starter ideas, only when there are no ideas at all. */
export const seedIdeas = async (): Promise<{ ok: true } | Failed> => {
  if (!(await admin())) return NOT_ALLOWED;
  if (!(await ideasRef().limit(1).get()).empty) {
    return { error: "There are already ideas, so none were added." };
  }

  const now = Date.now();
  const batch = adminDb().batch();
  STARTER_IDEAS.forEach((idea, index) => {
    // A second apart, so "New" keeps them in the order they're listed.
    const createdAt = new Date(now - index * 1000);
    batch.create(ideasRef().doc(), {
      ...idea,
      status: "open" satisfies IdeaStatus,
      voteCount: 0,
      authorId: null,
      authorName: "NotePal",
      createdAt,
      updatedAt: createdAt,
      hidden: false,
    });
  });
  await batch.commit();
  return { ok: true };
};
