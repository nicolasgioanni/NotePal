import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPublished, type Published } from "@/lib/published";
import { DeckView } from "./_components/deck-view";
import { NoteContent } from "./_components/note-content";
import { QuizView } from "./_components/quiz-view";

// A note, flashcard deck or quiz published to the web: public, no sign-in.
// It's read on the server with the Admin SDK on every request, so the page
// always shows the item as it is now and stops working the moment it's
// unpublished. A visitor can read the note, study the deck or take the quiz;
// nothing they do is saved.

/** One read per request, shared by the metadata and the page. */
const load = cache(async (slug: string) => {
  await connection();
  return getPublished(slug);
});

type Props = { params: Promise<{ slug: string }> };

/** The first lines of the note as plain text, for link previews. */
const excerpt = (markdown: string) => {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|>|[-*+]( \[[ xX]\])?|\d+\.)\s+/gm, "")
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
};

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** One sentence about the item, for link previews. */
const describe = (item: Published) => {
  switch (item.type) {
    case "note":
      return excerpt(item.markdown) || "A note shared with NotePal.";
    case "deck":
      return `A flashcard deck with ${count(item.cards.length, "card")}, shared with NotePal.`;
    case "quiz":
      return `A quiz with ${count(item.questions.length, "question")}, shared with NotePal.`;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await load(slug);
  if (!item) notFound();

  const description = describe(item);
  return {
    title: `${item.title} | NotePal`,
    description,
    // Shared by link only: keep these pages out of search results.
    robots: { index: false, follow: false },
    openGraph:
      item.type === "note"
        ? {
            type: "article",
            siteName: "NotePal",
            title: item.title,
            description,
            modifiedTime: item.updatedAt.toISOString(),
          }
        : {
            type: "website",
            siteName: "NotePal",
            title: item.title,
            description,
          },
    twitter: { card: "summary", title: item.title, description },
  };
}

export default async function PublishedPage({ params }: Props) {
  const { slug } = await params;
  const item = await load(slug);
  if (!item) notFound();

  if (item.type !== "note") {
    return (
      <article className="w-full min-w-0 max-w-3xl px-6 pb-4 sm:px-12">
        <h1 className="break-words pt-12 text-[32px] font-bold leading-[1.2] tracking-[-0.01em] sm:text-[40px] md:pt-16">
          {item.title}
        </h1>
        <p className="pb-8 pt-3 text-sm text-muted-foreground">
          {item.type === "deck"
            ? `Flashcard deck · ${count(item.cards.length, "card")}`
            : `Quiz · ${count(item.questions.length, "question")}`}
        </p>
        {item.type === "deck" ? (
          <DeckView cards={item.cards} />
        ) : (
          <QuizView questions={item.questions} />
        )}
      </article>
    );
  }

  const note = item;
  return (
    <article className="w-full min-w-0 max-w-[900px] px-6 sm:px-12 md:px-24">
      <h1 className="break-words pt-12 text-[40px] font-bold leading-[1.2] tracking-[-0.01em] md:pt-16">
        {note.title}
      </h1>
      <p className="pb-6 pt-3 text-sm text-muted-foreground">
        Last updated{" "}
        <time dateTime={note.updatedAt.toISOString()}>
          {note.updatedAt.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "UTC",
          })}
        </time>
      </p>
      {note.markdown.trim() ? (
        <NoteContent markdown={note.markdown} />
      ) : (
        <p className="text-muted-foreground">This note is empty.</p>
      )}
    </article>
  );
}
