import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ChevronRight } from "lucide-react";
import { Card, Cards } from "@/app/docs/_components/blocks";
import { TableOfContents } from "@/app/docs/_components/toc";
import { categoryOf, minutesToRead } from "../_components/guide";
import { findGuide, GUIDES } from "../_content";

type Props = { params: Promise<{ slug: string }> };

// One page per guide, all built ahead of time. Anything else is a 404.
export const dynamicParams = false;
export const generateStaticParams = () =>
  GUIDES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = findGuide((await params).slug);
  return guide ? { title: guide.title, description: guide.summary } : {};
}

const crumb =
  "rounded-sm outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60";

/**
 * A guide: where it sits (Guides > its category), its title, summary and
 * reading time, the text, and links to related guides. Its headings are
 * listed on the right on wide screens, as on a docs article.
 */
export default async function GuidePage({ params }: Props) {
  const guide = findGuide((await params).slug);
  if (!guide) notFound();

  const category = categoryOf(guide);
  const related = guide.related.flatMap((slug) => findGuide(slug) ?? []);

  return (
    <div className="flex min-w-0 justify-center">
      <main className="docs-content prose prose-sm min-w-0 max-w-none flex-1 px-5 pb-24 pt-10 dark:prose-invert prose-headings:font-semibold prose-h2:mt-10 prose-h2:text-xl prose-h3:text-base prose-a:text-foreground prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:before:content-none prose-code:after:content-none md:max-w-[720px] md:px-10">
        <header className="not-prose mb-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-muted-foreground"
          >
            <Link
              href="/guides"
              className={crumb}
            >
              Guides
            </Link>
            <ChevronRight
              aria-hidden
              className="h-3.5 w-3.5"
            />
            <Link
              href={`/guides#${category.id}`}
              className={crumb}
            >
              {category.title}
            </Link>
          </nav>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
            {guide.title}
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
            {guide.summary}
          </p>
          <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
            <BookOpen
              aria-hidden
              className="h-4 w-4"
            />
            {minutesToRead(guide)} min read
          </p>
        </header>

        {guide.body}

        {related.length > 0 && (
          <footer className="not-prose mt-14 border-t pt-8">
            <h2 className="text-base font-semibold text-foreground">
              Related guides
            </h2>
            <Cards>
              {related.map(({ slug, title, summary }) => (
                <Card
                  key={slug}
                  href={`/guides/${slug}`}
                  title={title}
                >
                  {summary}
                </Card>
              ))}
            </Cards>
          </footer>
        )}
      </main>
      <TableOfContents className="top-16 max-h-[calc(100vh-4rem)]" />
    </div>
  );
}
