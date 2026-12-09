"use client";

import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import Link from "next/link";

// A plain chat bubble with simple Markdown, for small chats that don't use
// the NotePal AI messages (the note's side chat now does: see note-chat.tsx).

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export function ChatMessage({ message: { role, content } }: { message: Message }) {
  return (
    <div
      className={cn(
        "flex",
        role === "user" ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "min-w-0",
          role === "user" && "max-w-[85%] rounded-2xl bg-muted px-3.5 py-1.5"
        )}
      >
        <div className="prose-sm w-full leading-normal prose-headings:text-base prose-headings:font-semibold prose-p:my-1 prose-ul:my-1 prose-ul:pl-5">
          <ReactMarkdown
            components={{
              a: ({ node, ref, ...props }) => (
                <Link
                  {...props}
                  href={props.href ?? ""}
                  className="text-muted-foreground hover:text-primary transition-colors underline"
                />
              ),
              ul: ({ node, ...props }) => (
                <ul
                  {...props}
                  className="list-disc"
                />
              ),
              li: ({ node, ...props }) => (
                <li
                  {...props}
                  className="list-disc"
                />
              ),
              code: ({ node, ...props }) => (
                <code
                  {...props}
                  className="rounded bg-muted px-1 py-0.5 text-[85%]"
                />
              ),
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
