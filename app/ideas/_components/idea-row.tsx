"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { ChevronUp } from "lucide-react";
import { TimeAgo } from "@/components/time-ago";
import { STATUS_LABELS, type Idea, type IdeaStatus } from "@/lib/ideas";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<IdeaStatus, string> = {
  open: "bg-foreground/[0.06] text-muted-foreground",
  planned: "bg-brand/10 text-brand",
  in_progress:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  done: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  declined: "bg-foreground/[0.06] text-muted-foreground line-through",
};

export const StatusBadge = ({ status }: { status: IdeaStatus }) => (
  <span
    className={cn(
      "inline-flex h-5 shrink-0 items-center rounded px-1.5 text-xs font-medium",
      STATUS_STYLES[status]
    )}
  >
    {STATUS_LABELS[status]}
  </span>
);

/** The upvote button with the count: pressed when the viewer has voted. */
export const VoteButton = ({
  idea,
  onVote,
  small,
}: {
  idea: Idea;
  onVote: (idea: Idea) => void;
  small?: boolean;
}) => (
  <button
    type="button"
    aria-pressed={idea.voted}
    aria-label={`${idea.voted ? "Remove your upvote from" : "Upvote"} “${idea.title}”. ${idea.voteCount} ${idea.voteCount === 1 ? "vote" : "votes"}.`}
    onClick={() => onVote(idea)}
    className={cn(
      "flex shrink-0 items-center justify-center rounded-lg border text-sm font-medium tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
      small ? "h-8 min-w-[52px] gap-x-1 px-2" : "h-[52px] w-12 flex-col",
      idea.voted
        ? "border-brand/50 bg-brand/10 text-brand hover:bg-brand/15"
        : "border-border text-muted-foreground hover:border-foreground/25 hover:bg-foreground/[0.04] hover:text-foreground"
    )}
  >
    <ChevronUp
      className="h-4 w-4"
      strokeWidth={2.5}
    />
    {idea.voteCount}
  </button>
);

// The description is Markdown, kept to a few inline and list elements.
// react-markdown doesn't render raw HTML, and anything not listed here is
// shown as its text.
const ALLOWED = ["p", "strong", "em", "del", "code", "ul", "ol", "li", "a", "br"];

const Description = ({ text }: { text: string }) => {
  const long = text.length > 180 || text.includes("\n");
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-1">
      <div
        className={cn(
          "break-words text-sm leading-relaxed text-muted-foreground [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded [&_code]:bg-foreground/[0.06] [&_code]:px-1 [&_code]:text-[13px] [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+*]:mt-2 [&_ul]:list-disc [&_ul]:pl-5",
          long && !expanded && "line-clamp-2"
        )}
      >
        <ReactMarkdown
          allowedElements={ALLOWED}
          unwrapDisallowed
          components={{
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
              >
                {children}
              </a>
            ),
          }}
        >
          {text}
        </ReactMarkdown>
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mt-1 rounded-sm text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
};

export const IdeaRow = ({
  idea,
  onVote,
  menu,
}: {
  idea: Idea;
  onVote: (idea: Idea) => void;
  /** The admin's menu for this idea, if the viewer is one. */
  menu?: React.ReactNode;
}) => (
  <li className={cn("flex gap-x-3 py-4 sm:gap-x-4", idea.hidden && "opacity-60")}>
    <VoteButton
      idea={idea}
      onVote={onVote}
    />
    <div className="min-w-0 flex-1">
      <div className="flex items-start gap-x-2">
        <h2 className="min-w-0 flex-1 break-words text-[15px] font-medium leading-snug">
          {idea.title}
        </h2>
        {menu}
      </div>
      {idea.description && <Description text={idea.description} />}
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <StatusBadge status={idea.status} />
        {idea.hidden && (
          <span className="inline-flex h-5 items-center rounded border border-dashed px-1.5 font-medium">
            Hidden
          </span>
        )}
        <span>{idea.author}</span>
        <span aria-hidden>·</span>
        <time
          dateTime={new Date(idea.createdAt).toISOString()}
          // The server and the browser can be a minute or a locale apart.
          suppressHydrationWarning
        >
          <TimeAgo time={idea.createdAt} />
        </time>
      </p>
    </div>
  </li>
);
