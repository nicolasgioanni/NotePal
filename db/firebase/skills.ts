"use server";

import { requireUserId } from "@/lib/auth";
import { adminDb, newDocId } from "@/lib/firebase-admin";
import { MAX_SKILLS, skillProblem, type SkillInput } from "@/lib/skills";
import { skillsOf } from "./skill-store";

// A user's own skills (users/{uid}/skills/{id}), managed in Settings.
// Problems the user can fix (a taken name, too many skills) are returned
// as `{ error }` rather than thrown, so the form can show them.

type Saved = { id: string } | { error: string };

/** Only these fields are taken from the client, trimmed. */
const clean = (input: SkillInput): SkillInput => ({
  name: String(input.name ?? "").trim(),
  description: String(input.description ?? "").trim(),
  body: String(input.body ?? "").trim(),
});

/** Creates a skill, or saves changes to the one with `id`. */
export const saveSkill = async (
  input: SkillInput,
  id?: string
): Promise<Saved> => {
  const userId = await requireUserId();
  const skill = clean(input);
  const problem = skillProblem(skill);
  if (problem) return { error: problem };

  const skills = skillsOf(userId);
  const ref = skills.doc(newDocId(id));
  const now = new Date();

  return adminDb().runTransaction(async (tx): Promise<Saved> => {
    // Read together, so two saves can't both take a name or the last place.
    const all = await tx.get(skills);
    const existing = all.docs.find((doc) => doc.id === ref.id);
    if (id && !existing) return { error: "This skill no longer exists." };
    if (all.docs.some((doc) => doc.id !== ref.id && doc.data().name === skill.name)) {
      return { error: `You already have a skill named /${skill.name}.` };
    }
    if (!existing && all.size >= MAX_SKILLS) {
      return { error: `You can have up to ${MAX_SKILLS} skills. Delete one first.` };
    }
    if (existing) tx.update(ref, { ...skill, updatedAt: now });
    else tx.create(ref, { ...skill, createdAt: now, updatedAt: now });
    return { id: ref.id };
  });
};

export const deleteSkill = async (id: string) => {
  const userId = await requireUserId();
  await skillsOf(userId).doc(newDocId(id)).delete();
};
