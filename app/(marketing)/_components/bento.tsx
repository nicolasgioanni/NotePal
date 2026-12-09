import { cn } from "@/lib/utils";
import { Eyebrow, Frame, SectionHeading } from "./section";
import { Reveal } from "./reveal";
import {
  FoldersVisual,
  ImportExportVisual,
  PublishVisual,
  SearchVisual,
  TrashVisual,
} from "./mock/bento-visuals";

const cells: {
  title: string;
  body: string;
  visual: React.ReactNode;
  className?: string;
}[] = [
  {
    title: "Search",
    body: "Press ⌘K to find any note, deck or quiz.",
    visual: <SearchVisual />,
    className: "sm:col-span-2 lg:col-span-4",
  },
  {
    title: "Folders and drag-and-drop",
    body: "Nest folders, set emoji icons, favorite pages, and drag to reorder.",
    visual: <FoldersVisual />,
    className: "sm:col-span-2 lg:col-span-2",
  },
  {
    title: "Publish to the web",
    body: "Publish a note as a public, read-only page. Unpublish it at any time.",
    visual: <PublishVisual />,
    className: "lg:col-span-2",
  },
  {
    title: "Import and export",
    body: "Import PDF, Word and Markdown files. Export notes as Markdown, Word or PDF.",
    visual: <ImportExportVisual />,
    className: "lg:col-span-2",
  },
  {
    title: "Trash",
    body: "Deleted pages stay in the trash for 30 days and can be restored.",
    visual: <TrashVisual />,
    className: "sm:col-span-2 lg:col-span-2",
  },
];

/**
 * A dark band in either theme: the `dark` class on the section switches the
 * tokens to the app's dark palette for everything inside it.
 */
export const Bento = () => {
  return (
    <section
      id="more"
      className="dark scroll-mt-14 border-t bg-[#141414] text-foreground"
    >
      <Frame>
        <Reveal className="px-6 py-16 sm:px-10 sm:py-24">
          <Eyebrow>Details</Eyebrow>
          <SectionHeading
            lead="More features."
            rest="Search, folders, publishing, import and export, and trash."
            className="mt-5 max-w-[640px]"
          />
        </Reveal>

        <div className="grid gap-px border-t bg-border sm:grid-cols-2 lg:grid-cols-6">
          {cells.map(({ title, body, visual, className }, index) => (
            <div
              key={title}
              className={cn("bg-[#141414]", className)}
            >
              <Reveal
                delay={(index % 3) * 80}
                className="flex h-full flex-col px-6 py-8 sm:px-10 sm:py-10"
              >
                <div className="flex min-h-[190px] flex-1 items-center pb-8">
                  {visual}
                </div>
                <h3 className="text-[15px] font-semibold">{title}</h3>
                <p className="mt-1 max-w-[340px] text-sm text-muted-foreground">
                  {body}
                </p>
              </Reveal>
            </div>
          ))}
        </div>
      </Frame>
    </section>
  );
};
