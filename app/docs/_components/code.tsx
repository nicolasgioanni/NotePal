import { CodeTabs } from "./code-tabs";
import { CopyButton } from "./copy-button";
import { highlight, type CodeLanguage } from "./highlight";

const LABELS: Record<CodeLanguage, string> = {
  bash: "Shell",
  javascript: "JavaScript",
  json: "JSON",
  http: "HTTP",
  text: "Text",
};

/**
 * A code block: a bar with what it is and a copy button, then the code,
 * highlighted on the server. Long lines scroll sideways.
 */
export async function Code({
  children,
  lang = "bash",
  title,
}: {
  children: string;
  lang?: CodeLanguage;
  /** Shown in the bar instead of the language, e.g. "Response". */
  title?: string;
}) {
  const code = children.trim();
  return (
    <div className="not-prose my-4 overflow-hidden rounded-lg border bg-muted/40">
      <div
        data-copy-skip
        className="flex h-9 items-center justify-between border-b pl-3.5 pr-1.5"
      >
        <span className="text-xs font-medium text-muted-foreground">
          {title ?? LABELS[lang]}
        </span>
        <CopyButton text={code} />
      </div>
      <div
        data-lang={lang}
        className="docs-code overflow-x-auto px-3.5 py-3 text-[13px] leading-relaxed"
        dangerouslySetInnerHTML={{ __html: await highlight(code, lang) }}
      />
    </div>
  );
}

export type CodeExample = {
  /** The tab's name, e.g. "cURL" or "200". */
  label: string;
  lang: CodeLanguage;
  code: string;
};

/**
 * Several versions of one example in one block, with a tab for each: the
 * same request in two languages, or the responses by status code.
 * `remember` names a choice that is kept across blocks and pages.
 */
export async function CodeGroup({
  examples,
  remember,
  label,
}: {
  examples: CodeExample[];
  remember?: string;
  /** What the tabs choose between, for screen readers. */
  label: string;
}) {
  return (
    <CodeTabs
      label={label}
      remember={remember}
      tabs={await Promise.all(
        examples.map(async ({ label, lang, code }) => ({
          label,
          lang,
          code: code.trim(),
          html: await highlight(code.trim(), lang),
        }))
      )}
    />
  );
}
