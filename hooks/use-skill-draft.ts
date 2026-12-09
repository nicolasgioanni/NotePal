import { create } from "zustand";
import { openSettings } from "@/components/settings/sections";

/**
 * A new skill asked for from outside Settings (the slash menu, or "save
 * this message as a skill"). The Skills section opens its form with it.
 */
export const useSkillDraft = create<{ draft: { body: string } | null }>(
  () => ({ draft: null })
);

/** Opens Settings on a new skill, optionally starting from some text. */
export const createSkillFrom = (body = "") => {
  useSkillDraft.setState({ draft: { body } });
  openSettings("skills");
};
