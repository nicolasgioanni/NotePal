import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import { noteIdFromPath } from "@/lib/note-links";

// Renders a note's stored Markdown on the server, with the same classes the
// editor gives each block (components/editor/extensions.ts) inside the same
// `.ProseMirror` wrapper, so a published note looks like it does in the app.
// react-markdown never renders raw HTML and drops unsafe link protocols.

type Hast = NonNullable<ExtraProps["node"]>;

const BLOCKS = ["p", "ul", "ol", "pre", "blockquote"];

/** Tag of a rendered child, whether it's a plain tag or one of the components below. */
const tagOf = (child: ReactNode) => {
  if (!isValidElement<ExtraProps>(child)) return undefined;
  return typeof child.type === "string" ? child.type : child.props.node?.tagName;
};

/** Whether a to-do item is ticked (its checkbox sits in the item or its first paragraph). */
const isChecked = (item: Hast): boolean =>
  item.children.some(
    (child) =>
      child.type === "element" &&
      ((child.tagName === "input" && !!child.properties.checked) ||
        (child.tagName === "p" && isChecked(child)))
  );

export function NoteContent({ markdown }: { markdown: string }) {
  return (
    <div className="ProseMirror published-note prose max-w-full dark:prose-invert">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) =>
            // A link to another of the author's notes: those are private, so
            // the public page shows just the title.
            noteIdFromPath(props.href ?? "") ? (
              <span>{props.children}</span>
            ) : (
              <a
                {...props}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="cursor-pointer text-muted-foreground underline decoration-muted-foreground/40 underline-offset-[3px] transition-colors hover:text-foreground"
              />
            ),
          ul: ({ node, className, ...props }) =>
            className?.includes("contains-task-list") ? (
              <ul
                {...props}
                data-type="taskList"
                className="not-prose"
              />
            ) : (
              <ul
                {...props}
                className="list-outside list-disc"
              />
            ),
          ol: ({ node, ...props }) => (
            <ol
              {...props}
              className="list-outside list-decimal"
            />
          ),
          li: ({ node, className, children, ...props }) => {
            if (!node || !className?.includes("task-list-item")) {
              return (
                <li
                  {...props}
                  className="leading-normal"
                >
                  {children}
                </li>
              );
            }

            // Same markup as the editor's to-do item: a checkbox, then the
            // text in a paragraph, then any nested list.
            const checked = isChecked(node);
            const parts = Children.toArray(children);
            const firstBlock = parts.findIndex((part) =>
              BLOCKS.includes(tagOf(part) ?? "")
            );
            const text = firstBlock === -1 ? parts : parts.slice(0, firstBlock);
            const rest = firstBlock === -1 ? [] : parts.slice(firstBlock);
            return (
              <li
                data-checked={checked}
                className="flex items-start gap-2"
              >
                <label>
                  <input
                    type="checkbox"
                    checked={checked}
                    readOnly
                    tabIndex={-1}
                    aria-label={checked ? "Done" : "Not done"}
                  />
                </label>
                <div>
                  {text.length > 0 && <p>{text}</p>}
                  {rest}
                </div>
              </li>
            );
          },
          // Drawn by the to-do item above.
          input: () => null,
          blockquote: ({ node, ...props }) => (
            <blockquote
              {...props}
              className="border-l-[3px] border-foreground"
            />
          ),
          pre: ({ node, ...props }) => (
            <pre
              {...props}
              className="overflow-x-auto rounded-lg bg-sidebar px-5 py-4 font-mono text-sm text-foreground"
            />
          ),
          code: ({ node, ...props }) => (
            <code
              {...props}
              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[85%] font-normal text-[#EB5757]"
            />
          ),
          hr: ({ node, ...props }) => (
            <hr
              {...props}
              className="my-3 border-t border-border"
            />
          ),
          img: ({ node, alt, ...props }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              {...props}
              alt={alt ?? ""}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="rounded-md"
            />
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
