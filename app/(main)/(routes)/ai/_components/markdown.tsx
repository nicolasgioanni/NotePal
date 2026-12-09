"use client";

import { memo } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { parseReference } from "@/lib/ai-chat/protocol";
import { SourceChip, useWorkspaceItems } from "./source-chip";

interface MarkdownProps {
  content: string;
  /** While the answer is still arriving. */
  streaming?: boolean;
}

/**
 * An assistant answer as rich text. Links the model wrote to workspace items
 * (notepal://document/<id> and so on) become chips that open the item.
 */
export const Markdown = memo(function Markdown({
  content,
  streaming,
}: MarkdownProps) {
  const findItem = useWorkspaceItems();

  // Don't flash the raw syntax of a link that's only half written.
  const text = streaming
    ? content.replace(/\[[^\]\n]*(\]\([^)\n]*)?$/, "")
    : content;

  return (
    <div className="chat-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        // The default drops unknown schemes, which would lose notepal://.
        urlTransform={(url) =>
          url.startsWith("notepal://") ? url : defaultUrlTransform(url)
        }
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith("notepal://")) {
              const reference = parseReference(href);
              const item =
                reference && findItem(reference.type, reference.id);
              // An id that isn't one of the user's items is just text.
              return item ? <SourceChip source={item} /> : <>{children}</>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            );
          },
          // Wide tables scroll sideways instead of stretching the page.
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
});
