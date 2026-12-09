// Skills: instructions that a slash command in the NotePal AI chat adds to
// one turn. Every command is a skill the user wrote, stored at
// users/{uid}/skills/{id}; a new account has none (demo accounts are given a
// few, see lib/demo-content.ts). No server-only imports: the browser and
// the server both use these.

export const MAX_SKILLS = 50;
export const MAX_SKILL_NAME_CHARS = 32;
export const MAX_SKILL_DESCRIPTION_CHARS = 120;
export const MAX_SKILL_BODY_CHARS = 8_000;

/** Where the text typed after the command goes in a skill's instructions. */
export const SKILL_INPUT = "{{input}}";

/** A user's own skill, stored at users/{uid}/skills/{id}. */
export interface Skill {
  id: string;
  /** Typed as "/name": lowercase letters, numbers and dashes. */
  name: string;
  description: string;
  /** The instructions, in Markdown. */
  body: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/** What the skill form sends to the server. */
export type SkillInput = Pick<Skill, "name" | "description" | "body">;

/** The skill a chat message was sent with, saved on the message. */
export type MessageSkill = { id: string; name: string };

const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Why a skill can't be saved as it is, or null when it can. */
export const skillProblem = ({
  name,
  description,
  body,
}: SkillInput): string | null => {
  if (!name) return "Give the skill a name.";
  if (name.length > MAX_SKILL_NAME_CHARS) {
    return `The name can be up to ${MAX_SKILL_NAME_CHARS} characters.`;
  }
  if (!SKILL_NAME.test(name)) {
    return "The name can use lowercase letters, numbers and dashes.";
  }
  if (description.length > MAX_SKILL_DESCRIPTION_CHARS) {
    return `The description can be up to ${MAX_SKILL_DESCRIPTION_CHARS} characters.`;
  }
  if (!body.trim()) return "Write the instructions for the skill.";
  if (body.length > MAX_SKILL_BODY_CHARS) {
    return `The instructions can be up to ${MAX_SKILL_BODY_CHARS.toLocaleString("en-US")} characters.`;
  }
  return null;
};

/** What is typed into the name field, turned into a valid name as far as possible. */
export const toSkillName = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-/, "")
    .slice(0, MAX_SKILL_NAME_CHARS);

/**
 * A skill's instructions for one turn: the text typed after the command
 * takes the place of {{input}}. A body without {{input}} is left as it is,
 * and the text follows it as the user's message.
 */
export const skillInstructions = (
  skill: { name: string; body: string },
  input: string
) =>
  `The user ran the /${skill.name} skill. Follow these instructions for this turn:\n\n${skill.body
    .trim()
    .split(SKILL_INPUT)
    .join(input.trim() || "(nothing was typed after the command)")}`;

/** A message sent with a skill, as text: "/name what was typed". */
export const withCommand = (skill: { name: string } | undefined, text: string) =>
  skill ? `/${skill.name} ${text}`.trim() : text;
