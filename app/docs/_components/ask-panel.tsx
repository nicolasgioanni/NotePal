"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, File, Square, X } from "lucide-react";
import { AiMark } from "@/app/(main)/(routes)/ai/_components/ai-mark";
import { readTextStream } from "@/lib/read-text-stream";
import { cn } from "@/lib/utils";

// "Ask AI" on the docs: a chat in a panel on the right, like the chat beside
// a note in the app. Beside the page on wide screens (the page makes room,
// see docs.css), a drawer over its right side on narrower ones, and the
// whole screen on a phone. The chat lives as long as the
// tab: it is kept while moving between docs pages, and nothing is saved.

type Message = { role: "user" | "assistant"; content: string; error?: boolean };

/** The panel's width, which the visitor can drag: its limits and where it is kept. */
const DEFAULT_WIDTH = 400;
const MIN_WIDTH = 320;
const MAX_WIDTH = 720;
const WIDTH_KEY = "docs-ask-width";
const clampWidth = (width: number) =>
  Math.round(
    Math.max(MIN_WIDTH, Math.min(width, MAX_WIDTH, window.innerWidth * 0.6))
  );
/** Room an endpoint page needs for its fields and examples side by side. */
const TWO_COLUMNS = 256 + 1180;

/** How much of the chat goes back with a question (see the route). */
const HISTORY = 6;
const MAX_QUESTION = 300;

// The header's button and the search dialog open the panel through this
// event, with the question to ask straight away, if there is one.
const OPEN_EVENT = "docs:ask";
export const openDocsAsk = (question?: string) =>
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: question ?? "" }));

/**
 * `text`, shown a little at a time. An answer here arrives almost at once
 * (the model is fast and the wait is in reading the docs), so without this
 * it would appear whole. The further behind, the faster it catches up.
 */
const usePaced = (text: string, active: boolean) => {
  // Only an answer that was seen arriving is paced; older ones are whole.
  const [pace] = useState(active);
  const [shown, setShown] = useState(0);
  const count = useRef(0);
  useEffect(() => {
    if (!pace) return;
    let frame = 0;
    const step = () => {
      const behind = text.length - count.current;
      if (behind > 0) {
        count.current += Math.max(2, Math.ceil(behind / 50));
        setShown(count.current);
      } else if (!active) {
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text, active, pace]);
  return pace ? text.slice(0, shown) : text;
};

/** One answer, as rich text. Links to docs pages are drawn as chips. */
function Answer({
  content,
  streaming,
  onNavigate,
}: {
  content: string;
  /** The answer is still arriving. */
  streaming: boolean;
  onNavigate: (href: string) => void;
}) {
  const paced = usePaced(content, streaming);
  const writing = paced.length < content.length || streaming;
  // Don't flash the raw syntax of a link that's only half written.
  const text = writing
    ? paced.replace(/\[[^\]\n]*(\]\([^)\n]*)?$/, "")
    : paced;
  if (!text) return <p className="ai-working text-sm">Reading the docs</p>;
  return (
    <div className="chat-prose text-sm dark:prose-invert">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // A link to a docs page is drawn like a source in the app's
          // chat, and opens beside the chat, without a page load.
          a: ({ href, children }) =>
            href?.startsWith("/") ? (
              <a
                href={href}
                className="not-prose inline-flex max-w-full items-center gap-1 rounded-md border bg-background px-1.5 align-middle text-[13px] font-medium leading-[22px] text-foreground no-underline transition-colors hover:bg-accent"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate(href);
                }}
              >
                <File className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{children}</span>
              </a>
            ) : (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline"
              >
                {children}
              </a>
            ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

const iconButton =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition hover:bg-foreground/[0.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-40";

export function DocsAsk() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [answering, setAnswering] = useState(false);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  // The latest `ask`, for the listeners below, which are set up once.
  const askRef = useRef<(question: string) => void>(() => {});

  const ask = async (text: string) => {
    const question = text.trim().slice(0, MAX_QUESTION);
    if (question.length < 3 || answering) return;
    const history = messages
      .filter((message) => !message.error)
      .slice(-HISTORY)
      .map(({ role, content }) => ({ role, content }));
    const controller = new AbortController();
    abort.current = controller;
    setDraft("");
    setAnswering(true);
    setMessages((list) => [
      ...list,
      { role: "user", content: question },
      { role: "assistant", content: "" },
    ]);
    /** Replaces the answer being written. */
    const answer = (message: Omit<Message, "role">) =>
      setMessages((list) => [
        ...list.slice(0, -1),
        { role: "assistant", ...message },
      ]);
    try {
      await readTextStream(
        "/api/docs/ask",
        { question, history },
        (content) => answer({ content }),
        controller.signal
      );
    } catch (failure) {
      if (!controller.signal.aborted) {
        answer({
          content:
            failure instanceof Error && failure.message
              ? failure.message
              : "Couldn't get an answer.",
          error: true,
        });
      }
    } finally {
      setAnswering(false);
    }
  };
  useEffect(() => {
    askRef.current = ask;
  });

  useEffect(() => {
    const onEvent = (event: Event) => {
      const question = (event as CustomEvent<string>).detail;
      setOpen(true);
      if (question) askRef.current(question);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "i") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener(OPEN_EVENT, onEvent);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onEvent);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // The width chosen last time.
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(WIDTH_KEY));
      // (After the first paint, so the server's markup is matched first.)
      if (saved) requestAnimationFrame(() => setWidth(clampWidth(saved)));
    } catch {}
  }, []);

  // The page makes room for the panel while it is open (docs.css), and is
  // told whether what is left fits its widest layout.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const fit = () => {
      root.style.setProperty("--docs-ask-width", `${width}px`);
      root.dataset.docsAsk =
        window.innerWidth - width >= TWO_COLUMNS ? "roomy" : "tight";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      delete root.dataset.docsAsk;
      root.style.removeProperty("--docs-ask-width");
    };
  }, [open, width]);

  useEffect(() => {
    if (!open) return;
    // (A moment later: it can't take the focus until it has become visible.)
    const timer = setTimeout(
      () => input.current?.focus({ preventScroll: true }),
      50
    );
    return () => clearTimeout(timer);
  }, [open]);

  /** Dragging the panel's left edge. */
  const resize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    // The page follows the drag at once, without its opening animation.
    document.documentElement.dataset.docsAskDragging = "";
    let latest = width;
    const move = (moved: PointerEvent) => {
      latest = clampWidth(window.innerWidth - moved.clientX);
      setWidth(latest);
    };
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      delete document.documentElement.dataset.docsAskDragging;
      try {
        localStorage.setItem(WIDTH_KEY, String(latest));
      } catch {}
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop, { once: true });
    handle.addEventListener("pointercancel", stop, { once: true });
  };

  // Follow the answer as it is written: whenever the list grows.
  const list = useRef<HTMLDivElement>(null);
  const chatting = messages.length > 0;
  useEffect(() => {
    if (!list.current) return;
    const observer = new ResizeObserver(() =>
      end.current?.scrollIntoView({ block: "end" })
    );
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [chatting]);

  const canSend = draft.trim().length >= 3 && !answering;

  return (
    <aside
      aria-label="Ask AI"
      style={{ "--width": `${width}px` } as React.CSSProperties}
      // Always there, closed off the right edge, so it slides in and out
      // like the chat beside a note and keeps its chat while closed.
      inert={!open}
      className={cn(
        "fixed inset-y-0 right-0 z-30 flex w-full flex-col bg-background transition-[transform,visibility] duration-200 ease-in-out motion-reduce:transition-none sm:w-[var(--width)] sm:border-l sm:shadow-xl xl:top-[6.5rem] xl:z-10 xl:shadow-none",
        !open && "invisible translate-x-full"
      )}
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the chat"
        title="Drag to resize"
        onPointerDown={resize}
        onDoubleClick={() => {
          setWidth(DEFAULT_WIDTH);
          try {
            localStorage.removeItem(WIDTH_KEY);
          } catch {}
        }}
        className="absolute inset-y-0 -left-1 z-10 hidden w-2 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 after:bg-transparent after:transition-colors hover:after:bg-foreground/20 active:after:bg-foreground/30 sm:block"
      />
      <div className="flex h-11 shrink-0 items-center gap-1 px-3">
        <p className="px-1.5 text-sm font-medium">Ask AI</p>
        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Close"
            title="Close"
            onClick={() => setOpen(false)}
            className={iconButton}
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
            <AiMark className="h-11 w-11" />
            <div className="px-2">
              <p className="text-sm font-medium">Ask about the docs</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Answers are written from these pages: the NotePal API, the MCP
                server, AI usage and models.
              </p>
            </div>
          </div>
        ) : (
          <div
            ref={list}
            className="flex flex-col gap-5 py-4"
          >
            {messages.map((message, index) =>
              message.role === "user" ? (
                <div
                  key={index}
                  className="max-w-[85%] self-end whitespace-pre-wrap break-words rounded-[18px] bg-muted px-4 py-2 text-[15px] leading-relaxed"
                >
                  {message.content}
                </div>
              ) : message.error ? (
                <p
                  key={index}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {message.content}
                </p>
              ) : (
                <Answer
                  key={index}
                  content={message.content}
                  streaming={answering && index === messages.length - 1}
                  onNavigate={(href) => {
                    router.push(href);
                    // On a phone the panel covers the page.
                    if (window.innerWidth < 640) setOpen(false);
                  }}
                />
              )
            )}
            <div ref={end} />
          </div>
        )}
      </div>

      <div className="shrink-0 px-3 pb-3">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(draft);
          }}
          onClick={() => input.current?.focus()}
          className="flex cursor-text flex-col gap-1 rounded-[20px] border bg-background p-2 shadow-card dark:bg-card"
        >
          <textarea
            ref={input}
            rows={1}
            value={draft}
            maxLength={MAX_QUESTION}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                ask(draft);
              } else if (event.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder="Ask a question about the docs"
            aria-label="Question"
            className="max-h-40 min-h-[43px] w-full resize-none bg-transparent px-2.5 pt-2 text-[15px] leading-6 outline-none [field-sizing:content] placeholder:text-muted-foreground"
          />
          <div className="flex justify-end">
            {answering ? (
              <button
                type="button"
                aria-label="Stop"
                onClick={() => abort.current?.abort()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-85"
              >
                <Square className="h-3 w-3 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send"
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground transition",
                  canSend ? "hover:bg-brand/90" : "cursor-default opacity-35"
                )}
              >
                <ArrowUp className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
        </form>
        <p className="px-2 pt-2 text-center text-[11px] leading-snug text-muted-foreground">
          Written by AI from these docs. Check the page it points to before
          relying on a detail.
        </p>
      </div>
    </aside>
  );
}
