import "server-only";

import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

// Syntax highlighting for the docs' code blocks, done on the server so the
// browser gets coloured HTML and no highlighter. Only the languages the
// docs use are loaded.

export type CodeLanguage = "bash" | "javascript" | "json" | "http" | "text";

const highlighter = createHighlighterCore({
  themes: [
    import("shiki/themes/github-light.mjs"),
    import("shiki/themes/github-dark.mjs"),
  ],
  langs: [
    import("shiki/langs/bash.mjs"),
    import("shiki/langs/javascript.mjs"),
    import("shiki/langs/json.mjs"),
    import("shiki/langs/http.mjs"),
  ],
  engine: createJavaScriptRegexEngine(),
});

/**
 * The code as HTML. Each token carries both themes' colours as CSS
 * variables; docs.css picks one by the page's theme.
 */
export const highlight = async (code: string, lang: CodeLanguage) =>
  (await highlighter).codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
  });
