import { TableOfContents } from "@/app/docs/_components/toc";

/**
 * A docs page that reads as an article (the guides, the MCP pages and the
 * API overview): the text in a column, and its headings on the right.
 */
export default function ArticleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 justify-center">
      <main
        data-docs-page
        className="docs-content prose prose-sm min-w-0 max-w-none flex-1 px-5 py-10 dark:prose-invert prose-headings:font-semibold prose-h2:mt-10 prose-h2:text-xl prose-h3:text-base prose-a:text-foreground prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:font-normal prose-code:before:content-none prose-code:after:content-none md:max-w-[720px] md:px-10">
        {children}
      </main>
      <TableOfContents />
    </div>
  );
}
