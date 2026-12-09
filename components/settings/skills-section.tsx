"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteAlertDialog } from "@/app/(main)/(routes)/_components/delete-alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveSkill } from "@/db/firebase/skills";
import { useSkillDraft } from "@/hooks/use-skill-draft";
import { useDeleteSkill, useSkills } from "@/hooks/use-skills";
import {
  MAX_SKILLS,
  MAX_SKILL_BODY_CHARS,
  MAX_SKILL_DESCRIPTION_CHARS,
  SKILL_INPUT,
  skillProblem,
  toSkillName,
  type Skill,
  type SkillInput,
} from "@/lib/skills";
import { cn } from "@/lib/utils";
import { SectionTitle } from "./setting-row";

/** The skill in the form: a new one, or the saved one with this id. */
type Editing = SkillInput & { id?: string };

const label = "mb-1.5 block text-sm font-medium text-foreground";
const hint = "mt-1.5 text-xs leading-relaxed text-muted-foreground";

/** The form for a new skill or for changes to a saved one. */
const SkillForm = ({
  initial,
  taken,
  onDone,
}: {
  initial: Editing;
  /** Names of the user's other skills. */
  taken: string[];
  onDone: () => void;
}) => {
  const [skill, setSkill] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  // Shown once Save has been pressed, then kept up to date.
  const [error, setError] = useState<string | null>(null);

  const problemOf = (value: Editing) =>
    skillProblem(value) ??
    (taken.includes(value.name)
      ? `You already have a skill named /${value.name}.`
      : null);

  const change = (changes: Partial<SkillInput>) => {
    const next = { ...skill, ...changes };
    setSkill(next);
    if (error) setError(problemOf(next));
  };

  const save = async () => {
    const problem = problemOf(skill);
    if (problem) return setError(problem);
    setSaving(true);
    try {
      const result = await saveSkill(
        { name: skill.name, description: skill.description, body: skill.body },
        skill.id
      );
      if ("error" in result) return setError(result.error);
      toast.success(skill.id ? "Skill saved" : `Skill /${skill.name} created`);
      onDone();
    } catch (failure) {
      console.error("Couldn't save the skill.", failure);
      setError("Couldn't save the skill. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="flex flex-col gap-5"
    >
      <SectionTitle className="mb-0">
        {skill.id ? "Edit skill" : "New skill"}
      </SectionTitle>
      <div>
        <label
          htmlFor="skill-name"
          className={label}
        >
          Name
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            /
          </span>
          <Input
            id="skill-name"
            value={skill.name}
            onChange={(event) => change({ name: toSkillName(event.target.value) })}
            placeholder="cornell"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus={!skill.id}
            className="pl-6"
          />
        </div>
        <p className={hint}>
          What you type after / in the chat. Lowercase letters, numbers and
          dashes.
        </p>
      </div>
      <div>
        <label
          htmlFor="skill-description"
          className={label}
        >
          Description
        </label>
        <Input
          id="skill-description"
          value={skill.description}
          onChange={(event) => change({ description: event.target.value })}
          maxLength={MAX_SKILL_DESCRIPTION_CHARS}
          placeholder="Turn a note into Cornell notes"
          autoComplete="off"
        />
        <p className={hint}>One line, shown next to the name in the menu.</p>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label
            htmlFor="skill-body"
            className="text-sm font-medium text-foreground"
          >
            Instructions
          </label>
          <div
            role="tablist"
            aria-label="Instructions"
            className="flex rounded-md bg-muted p-0.5 text-xs font-medium"
          >
            {[
              { label: "Write", active: !preview },
              { label: "Preview", active: preview },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={tab.active}
                onClick={() => setPreview(tab.label === "Preview")}
                className={cn(
                  "rounded px-2.5 py-1 text-muted-foreground transition-colors",
                  tab.active && "bg-background text-foreground shadow-sm"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        {preview ? (
          <div className="min-h-[220px] rounded-md border px-3 py-2">
            {skill.body.trim() ? (
              <div className="chat-prose text-sm">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {skill.body}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing to preview.</p>
            )}
          </div>
        ) : (
          <Textarea
            id="skill-body"
            value={skill.body}
            onChange={(event) => change({ body: event.target.value })}
            maxLength={MAX_SKILL_BODY_CHARS}
            placeholder={`Rewrite the note as Cornell notes: cues on the left, notes on the right and a summary at the end.\n\nNote or topic: ${SKILL_INPUT}`}
            className="min-h-[220px] resize-y font-mono text-[13px] leading-relaxed"
          />
        )}
        <div className="flex items-start justify-between gap-4">
          <p className={hint}>
            Markdown. NotePal AI follows these instructions when you run the
            skill. <code className="rounded bg-muted px-1">{SKILL_INPUT}</code>{" "}
            is replaced by the text you type after the command; without it,
            that text is sent as your message.
          </p>
          <p className={cn(hint, "shrink-0 tabular-nums")}>
            {skill.body.length.toLocaleString("en-US")} /{" "}
            {MAX_SKILL_BODY_CHARS.toLocaleString("en-US")}
          </p>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDone}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={saving}
        >
          {saving ? "Saving…" : skill.id ? "Save" : "Create skill"}
        </Button>
      </div>
    </form>
  );
};

const row =
  "flex items-center justify-between gap-x-4 px-3.5 py-2.5 first:rounded-t-lg last:rounded-b-lg";
const iconButton =
  "flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground";

export function SkillsSection() {
  const skills = useSkills();
  const deleteSkill = useDeleteSkill();
  const draft = useSkillDraft((state) => state.draft);
  // Opened from the chat ("Create a skill"): start in the form.
  const [editing, setEditing] = useState<Editing | null>(() =>
    draft ? { name: "", description: "", body: draft.body } : null
  );
  const [deleting, setDeleting] = useState<Skill | null>(null);

  useEffect(() => {
    if (draft) useSkillDraft.setState({ draft: null });
  }, [draft]);

  if (editing) {
    return (
      <SkillForm
        initial={editing}
        taken={(skills ?? [])
          .filter((skill) => skill.id !== editing.id)
          .map((skill) => skill.name)}
        onDone={() => setEditing(null)}
      />
    );
  }

  const full = (skills?.length ?? 0) >= MAX_SKILLS;

  return (
    <div>
      <SectionTitle>Skills</SectionTitle>
      <p className="pb-4 text-sm leading-relaxed text-muted-foreground">
        A skill is a saved instruction for NotePal AI that you run as a
        command. Type / in the chat, choose the skill, and add any text it
        should work on.
      </p>

      <div className="flex items-center justify-between gap-4 pb-2">
        <p className="section-label">Your skills</p>
        <Button
          size="sm"
          variant="outline"
          disabled={full}
          title={full ? `You can have up to ${MAX_SKILLS} skills.` : undefined}
          onClick={() => setEditing({ name: "", description: "", body: "" })}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New skill
        </Button>
      </div>
      {skills && skills.length > 0 ? (
        <ul className="flex flex-col divide-y rounded-lg border">
          {skills.map((skill) => (
            <li
              key={skill.id}
              className={row}
            >
              <button
                type="button"
                onClick={() => setEditing(skill)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-sm font-medium text-foreground">
                  /{skill.name}
                </p>
                {skill.description && (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {skill.description}
                  </p>
                )}
              </button>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  aria-label={`Edit /${skill.name}`}
                  title="Edit"
                  onClick={() => setEditing(skill)}
                  className={iconButton}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete /${skill.name}`}
                  title="Delete"
                  onClick={() => setDeleting(skill)}
                  className={iconButton}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed px-3.5 py-6 text-center text-sm text-muted-foreground">
          {skills ? "You have no skills yet." : "Loading…"}
        </p>
      )}

      <DeleteAlertDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void deleteSkill(deleting.id);
          setDeleting(null);
        }}
        title={`Delete /${deleting?.name ?? ""}?`}
        description="The skill is deleted for good. Messages already sent with it stay in your chats."
      />
    </div>
  );
}
