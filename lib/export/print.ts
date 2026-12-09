import MarkdownIt from "markdown-it";

// PDF export uses the browser's own "Save as PDF". The note is rendered into
// a hidden iframe as a small standalone page with a print stylesheet, and
// that page is printed. Compared with drawing a PDF on the server this needs
// no PDF library or bundled fonts, and the browser's text engine gives real
// typography: kerning, any language or emoji, selectable text, live links.

// HTML inside notes is not rendered (markdown-it's default), so a note can't
// inject markup into the printed page.
const md = new MarkdownIt({ linkify: true });

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const STYLES = `
  /* No page margins: that is what makes browsers leave out their own header
     and footer (date, URL, page number). The margins come from the spacer
     rows below instead, which repeat on every page. */
  @page { margin: 0; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    color: #37352f;
    background: #fff;
    font: 11pt/1.6 Inter, ui-sans-serif, -apple-system, "Segoe UI", Roboto,
      "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    font-kerning: normal;
    text-rendering: optimizeLegibility;
    overflow-wrap: break-word;
  }
  table.page { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.page > thead > tr > td, table.page > tfoot > tr > td { height: 18mm; padding: 0; }
  table.page > tbody > tr > td { padding: 0 20mm; vertical-align: top; }

  h1, h2, h3, h4, h5, h6 {
    font-weight: 650;
    line-height: 1.3;
    letter-spacing: -0.01em;
    margin: 1.6em 0 0.4em;
    break-after: avoid;
  }
  h1.title { font-size: 26pt; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 0.6em; }
  h1 { font-size: 19pt; }
  h2 { font-size: 15pt; }
  h3 { font-size: 12.5pt; }
  h4, h5, h6 { font-size: 11pt; }
  p { margin: 0 0 0.7em; orphans: 3; widows: 3; }
  a { color: #0b6bcb; text-decoration: underline; text-decoration-color: rgba(11, 107, 203, 0.4); text-underline-offset: 2px; }
  strong { font-weight: 650; }
  ul, ol { margin: 0 0 0.7em; padding-left: 1.5em; }
  li { margin: 0.15em 0; }
  li > p { margin: 0 0 0.3em; }
  li > ul, li > ol { margin: 0.15em 0 0; }
  li.task { list-style: none; position: relative; }
  li.task::before {
    content: "";
    position: absolute;
    left: -1.45em;
    top: 0.32em;
    width: 0.85em;
    height: 0.85em;
    border: 1.2px solid #55534e;
    border-radius: 2.5px;
  }
  li.task.done::before {
    border-color: #2383e2;
    background: #2383e2 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 6.2l2.3 2.3 4.7-5' fill='none' stroke='white' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 100% no-repeat;
  }
  li.task.done { color: #787774; text-decoration: line-through; text-decoration-color: rgba(120, 119, 116, 0.6); }
  blockquote { margin: 0 0 0.7em; padding: 0.1em 0 0.1em 1em; border-left: 3px solid #37352f; }
  blockquote > :last-child { margin-bottom: 0; }
  code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; }
  code { font-size: 0.86em; background: #f1f1ef; color: #c4423b; padding: 0.12em 0.35em; border-radius: 3px; }
  pre {
    margin: 0.3em 0 1em;
    padding: 0.9em 1.1em;
    background: #f7f7f5;
    border-radius: 6px;
    font-size: 9.5pt;
    line-height: 1.5;
    white-space: pre-wrap;
    tab-size: 2;
    break-inside: avoid;
  }
  pre code { background: none; color: inherit; padding: 0; font-size: inherit; }
  hr { border: 0; border-top: 1px solid #e3e2e0; margin: 1.4em 0; }
  img { max-width: 100%; }
  .note table { width: 100%; border-collapse: collapse; margin: 0.3em 0 1em; font-size: 10pt; break-inside: avoid; }
  .note th, .note td { border: 1px solid #e3e2e0; padding: 0.4em 0.65em; text-align: left; vertical-align: top; }
  .note th { background: #f7f7f5; font-weight: 650; }
`;

/** A complete HTML page for the note, laid out for printing. */
export function noteToPrintHtml(title: string, markdown: string) {
  const body = md
    .render(markdown)
    // To-dos ("- [ ] …") become list items with a drawn check box.
    .replace(/<li>(\s*<p>)?\[([ xX])\]\s+/g, (_match, paragraph = "", mark) =>
      `<li class="task${mark === " " ? "" : " done"}">${paragraph}`
    );

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body>
<table class="page">
<thead><tr><td></td></tr></thead>
<tbody><tr><td class="note">
<h1 class="title">${escapeHtml(title)}</h1>
${body}
</td></tr></tbody>
<tfoot><tr><td></td></tr></tfoot>
</table>
</body>
</html>`;
}

/**
 * Opens the browser's print dialog for the note, where "Save as PDF" writes
 * the file. `fileName` (without extension) is the name the dialog suggests.
 */
export function printNote(title: string, markdown: string, fileName: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  frame.srcdoc = noteToPrintHtml(title, markdown);

  frame.onload = () => {
    const view = frame.contentWindow;
    if (!view) return frame.remove();

    // Browsers name the PDF after the page title; some use the outer page's.
    const pageTitle = document.title;
    view.document.title = fileName;
    document.title = fileName;

    const cleanUp = () => {
      document.title = pageTitle;
      frame.remove();
    };
    view.addEventListener("afterprint", cleanUp, { once: true });

    view.focus();
    view.print();
  };

  document.body.appendChild(frame);
}
