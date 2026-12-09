"use client";

import { useEffect, useRef, useState } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { ArrowUp, Loader2, MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { readTextStream } from "@/lib/read-text-stream";
import { Question, UserAnswer } from "@/models/types";
import { ChatMessage } from "../../documents/[documentId]/_components/_chat/chat-bot";

type Message = { id: string; role: "user" | "assistant"; content: string };

interface ExplainChatProps {
  quizId: string;
  question: Question;
  /** The user's answer; left out for a question that wasn't answered. */
  answer?: UserAnswer;
  /** The saved attempt the question is part of; left out during practice. */
  resultId?: string;
}

const TITLE = "Explain this question";

/**
 * The "Explain" button of an answered question and the chat it opens (a side
 * sheet on desktop, a drawer on mobile). The first answer is requested when
 * the chat is first opened; after that the user can ask follow-ups. Nothing
 * is saved: the conversation lasts as long as the question is on screen.
 */
export const ExplainChat = ({
  quizId,
  question,
  answer,
  resultId,
}: ExplainChatProps) => {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    if (scrollArea.current) {
      scrollArea.current.scrollTop = scrollArea.current.scrollHeight;
    }
  }, [messages, isLoading, open]);

  /** Asks for the next answer, given the conversation so far. */
  const request = async (history: Message[]) => {
    const assistantId = crypto.randomUUID();
    const controller = new AbortController();
    abort.current = controller;

    setMessages(history);
    setError(null);
    setIsLoading(true);

    try {
      await readTextStream(
        "/api/quiz-explain",
        {
          quizId,
          questionId: question.id,
          resultId,
          // During practice the answer may not be saved yet.
          ...(!resultId && { answer: answer?.answer, answers: answer?.answers }),
          messages: history.map(({ role, content }) => ({ role, content })),
        },
        (text) =>
          setMessages([
            ...history,
            { id: assistantId, role: "assistant", content: text },
          ]),
        controller.signal
      );
    } catch (e) {
      if (controller.signal.aborted) return;
      console.error("Failed to explain the question", e);
      // Drop a half-written answer so "Try again" asks for it again.
      setMessages(history);
      setError(
        e instanceof Error && e.message
          ? e.message
          : "Failed to explain the question"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && !started.current) {
      started.current = true;
      void request([]);
    }
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = input.trim();
    if (!content || isLoading || messages.length === 0) return;
    setInput("");
    void request([
      ...messages,
      { id: crypto.randomUUID(), role: "user", content },
    ]);
  };

  const waiting =
    isLoading && messages[messages.length - 1]?.role !== "assistant";

  const chat = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollArea}
        className="flex min-h-0 flex-1 flex-col gap-y-4 overflow-y-auto px-4 pt-2"
      >
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
          />
        ))}
        {waiting && <p className="ai-working text-sm">Thinking</p>}
        {error && (
          <div
            role="alert"
            className="flex flex-col items-start gap-y-2 text-sm"
          >
            <p className="text-muted-foreground">{error}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => request(messages)}
            >
              Try again
            </Button>
          </div>
        )}
      </div>
      <div className="flex px-3 pb-3 pt-2">
        <form
          ref={form}
          onSubmit={onSubmit}
          className="flex w-full items-end gap-x-1 rounded-xl border bg-background py-1.5 pl-3 pr-1.5 shadow-card"
        >
          <TextareaAutosize
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask a follow-up question"
            aria-label="Ask a follow-up question"
            maxLength={2000}
            disabled={isLoading}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                form.current?.requestSubmit();
              }
            }}
            className="max-h-40 w-full resize-none bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground placeholder-shown:truncate"
          />
          <Button
            className="h-7 w-7 shrink-0 rounded-full"
            size="hug"
            disabled={isLoading || !input.trim() || messages.length === 0}
            aria-label="Send message"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="self-start bg-background/60"
        onClick={() => onOpenChange(true)}
      >
        <MessageCircleQuestion className="mr-2 h-4 w-4" />
        Explain
      </Button>

      {isDesktop ? (
        <Sheet
          open={open}
          onOpenChange={onOpenChange}
        >
          <SheetContent
            side="right"
            className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <SheetHeader className="space-y-1 border-b px-4 py-3 pr-10 text-left">
              <SheetTitle className="text-sm font-medium">{TITLE}</SheetTitle>
              <SheetDescription className="line-clamp-2">
                {question.question}
              </SheetDescription>
            </SheetHeader>
            {chat}
          </SheetContent>
        </Sheet>
      ) : (
        <Drawer
          open={open}
          onOpenChange={onOpenChange}
        >
          <DrawerContent
            className="h-[85dvh]"
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => event.preventDefault()}
          >
            <DrawerHeader className="border-b text-left">
              <DrawerTitle className="text-sm font-medium">{TITLE}</DrawerTitle>
              <DrawerDescription className="line-clamp-2">
                {question.question}
              </DrawerDescription>
            </DrawerHeader>
            {chat}
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
};
