import Link from "next/link";
import { BookOpen } from "lucide-react";
import { minutesToRead, type Guide } from "./_components/guide";
import { ThemedImage } from "./_components/screenshot";
import { GUIDES, GUIDES_BY_CATEGORY } from "./_content";

/**
 * One guide in a category's list: its title, summary and reading time, and
 * a small screenshot from it on screens wide enough for one.
 */
const GuideRow = ({ guide }: { guide: Guide }) => (
  <Link
    href={`/guides/${guide.slug}`}
    className="group -mx-3 flex items-start gap-5 rounded-lg px-3 py-4 outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:ring-2 focus-visible:ring-ring/60"
  >
    <div className="min-w-0 flex-1">
      <h3 className="text-[15px] font-semibold text-foreground">{guide.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {guide.summary}
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <BookOpen
          aria-hidden
          className="h-3.5 w-3.5"
        />
        {minutesToRead(guide)} min read
      </p>
    </div>
    <div
      aria-hidden
      className="hidden aspect-[25/18] w-36 shrink-0 overflow-hidden rounded-md border sm:block"
    >
      <ThemedImage
        shot={guide.cover}
        alt=""
        sizes="144px"
        className="h-full w-full object-cover object-left-top"
      />
    </div>
  </Link>
);

/**
 * The guides hub: a title and what the guides cover, then every guide
 * under its category.
 */
export default function GuidesHub() {
  return (
    <main className="mx-auto w-full max-w-[800px] px-5 pb-24 pt-10 md:px-10 md:pt-14">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Guides
        </h1>
        <p className="mt-3 max-w-[62ch] text-lg leading-relaxed text-muted-foreground">
          How to do things in NotePal, step by step: write and organize notes,
          study with flashcards and quizzes, ask NotePal AI, and share or
          connect your notes.
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          {GUIDES.length} guides
        </p>
      </header>

      {GUIDES_BY_CATEGORY.map(({ category, guides }) => (
        <section
          key={category.id}
          id={category.id}
          aria-labelledby={`${category.id}-title`}
          className="mt-10 scroll-mt-24"
        >
          <h2
            id={`${category.id}-title`}
            className="text-xl font-semibold tracking-tight text-foreground"
          >
            {category.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {category.description}
          </p>
          <ul className="mt-3 divide-y border-y">
            {guides.map((guide) => (
              <li key={guide.slug}>
                <GuideRow guide={guide} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-12 text-sm text-muted-foreground">
        Writing code against NotePal? The REST API and the MCP server are
        covered in the{" "}
        <Link
          href="/docs"
          className="font-medium text-foreground underline underline-offset-4"
        >
          API and MCP docs
        </Link>
        .
      </p>
    </main>
  );
}
