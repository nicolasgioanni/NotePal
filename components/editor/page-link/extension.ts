import { mergeAttributes, Node, ReactNodeViewRenderer } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { ResolvedPos } from "@tiptap/pm/model";
import { Suggestion } from "@tiptap/suggestion";
import {
  fuzzyScore,
  noteHref,
  noteIdFromPath,
  noteIdFromUrl,
} from "@/lib/note-links";
import { PageLinkView } from "./page-link-view";
import { menuKeyHandler, noteTitles, usePageLinkMenu } from "./store";

// An inline link to another note, like Notion's page mentions. The node only
// stores the note's id (plus the title it had when saved, as a fallback); the
// view looks the note up in the live cache, so it always shows the current
// title and icon, and a "deleted" style once the note is gone.

const menuKey = new PluginKey("pageLinkMenu");
const pasteKey = new PluginKey("pageLinkPaste");

// Stands in for inline nodes (other page links, line breaks) when reading the
// text before the cursor, so string offsets equal document offsets.
const LEAF = "￼";

// "[[" anywhere, or "@" at the start of a word, followed by up to 40
// characters of query that don't start with a space.
const TRIGGER = new RegExp(
  `(\\[\\[|(?<=^|\\s)@)((?!\\s)[^\\[\\]@${LEAF}]{0,40})$`
);

/** Where the menu was closed with Escape; it stays closed for that trigger. */
let dismissedAt: number | null = null;

const findTrigger = ({ $position }: { $position: ResolvedPos }) => {
  const before = $position.parent.textBetween(
    0,
    $position.parentOffset,
    undefined,
    LEAF
  );
  const match = TRIGGER.exec(before);
  if (!match) {
    dismissedAt = null;
    return null;
  }

  const [text, trigger, query] = match;
  // "@" also turns up in ordinary sentences. Once the query runs to several
  // words, keep the menu only while it still matches a note; "[[" is always
  // deliberate, so it can name a new note of any length.
  if (
    trigger === "@" &&
    query.includes(" ") &&
    !Array.from(noteTitles.values()).some(
      (title) => fuzzyScore(title, query) !== null
    )
  ) {
    return null;
  }

  return {
    range: { from: $position.start() + match.index, to: $position.pos },
    query,
    text,
  };
};

export const PageLink = Node.create({
  name: "pageLink",
  // Ahead of the Link mark and the Markdown extension, so note URLs become
  // page links both when Markdown is loaded and when a URL is pasted.
  priority: 1000,
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: { default: null },
      label: { default: "Untitled" },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'a[href^="/documents/"]',
        priority: 60,
        getAttrs: (element) => {
          const id = noteIdFromPath(element.getAttribute("href") ?? "");
          return id ? { id, label: element.textContent || "Untitled" } : false;
        },
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      "a",
      mergeAttributes(HTMLAttributes, {
        href: noteHref(node.attrs.id),
        "data-page-link": "",
      }),
      node.attrs.label,
    ];
  },

  renderText({ node }) {
    return noteTitles.get(node.attrs.id) ?? node.attrs.label;
  },

  addNodeView() {
    return ReactNodeViewRenderer(PageLinkView);
  },

  addStorage() {
    return {
      // tiptap-markdown: save as [Title](/documents/<id>). Loading needs no
      // rule of its own: markdown-it turns that into <a href>, which
      // parseHTML above reads back as a page link.
      markdown: {
        serialize(
          state: { write: (text: string) => void; esc: (text: string) => string },
          node: { attrs: { id: string; label: string } }
        ) {
          const title = noteTitles.get(node.attrs.id) ?? node.attrs.label;
          state.write(`[${state.esc(title)}](${noteHref(node.attrs.id)})`);
        },
        parse: {},
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      // The "@" / "[[" menu. This only tracks the trigger; the menu itself
      // is a React component (page-link-menu.tsx) fed through the store.
      Suggestion({
        editor: this.editor,
        pluginKey: menuKey,
        findSuggestionMatch: findTrigger,
        allow: ({ range }) => range.from !== dismissedAt,
        decorationClass: "page-link-query",
        decorationEmptyClass: "page-link-query-empty",
        render: () => {
          const show = (props: {
            query: string;
            range: { from: number; to: number };
            clientRect?: (() => DOMRect | null) | null;
          }) =>
            usePageLinkMenu.setState({
              open: true,
              query: props.query,
              range: props.range,
              clientRect: props.clientRect ?? null,
            });

          return {
            onStart: show,
            onUpdate: show,
            onExit: () => usePageLinkMenu.setState({ open: false }),
            onKeyDown: ({ view, event, range }) => {
              if (event.key === "Escape") {
                dismissedAt = range.from;
                // An empty transaction makes the plugin re-check `allow`.
                view.dispatch(view.state.tr);
                return true;
              }
              return menuKeyHandler.current?.(event) ?? false;
            },
          };
        },
      }),

      // Pasting the URL of one of your notes inserts a page link.
      new Plugin({
        key: pasteKey,
        props: {
          handlePaste: (view, event) => {
            const text = event.clipboardData?.getData("text/plain") ?? "";
            const id = noteIdFromUrl(text);
            const title = id ? noteTitles.get(id) : undefined;
            if (!id || title === undefined) return false;

            view.dispatch(
              view.state.tr
                .replaceSelectionWith(this.type.create({ id, label: title }))
                .scrollIntoView()
            );
            return true;
          },
        },
      }),
    ];
  },
});
