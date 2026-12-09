import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2, H3 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { importDialog, noteExportMenu } from "./images";

export const importAndExportNotes: Guide = {
  slug: "import-and-export-notes",
  title: "Import and export notes",
  summary:
    "Turn Markdown, text, Word and PDF files into notes, export one note as Markdown, Word or PDF, and download everything as a .zip.",
  category: "notes",
  cover: importDialog,
  related: ["write-and-format-notes", "organize-notes", "lecture-notes"],
  body: (
    <>
      <H2>Import files as notes</H2>
      <p>Each file you import becomes one note.</p>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>Import</strong>. To import into a folder, use the{" "}
          <strong>+</strong> button on the folder&apos;s row and choose{" "}
          <strong>Import</strong> there.
        </Step>
        <Step>
          Drop files on the dialog, or choose <strong>choose files</strong>{" "}
          and pick them. You can add several at once.
        </Step>
        <Step>
          Check <strong>Add to</strong>, which is the folder the notes will go
          in, and change it if you need to.
        </Step>
        <Step>
          Wait for each file to show <strong>Imported.</strong> If you
          imported one file, its note opens. With several, the list stays open
          so you can read each result, then choose <strong>Done</strong>.
        </Step>
      </Steps>
      <Screenshot
        shot={importDialog}
        caption="The Import dialog."
      />

      <H3>What can be imported</H3>
      <ul>
        <li>
          Markdown and text files (<code>.md</code>, <code>.markdown</code>,{" "}
          <code>.txt</code>), Word documents (<code>.docx</code>) and PDFs (
          <code>.pdf</code>).
        </li>
        <li>Each file can be up to 4 MB.</li>
        <li>
          Images inside a document are skipped. Tables in Word and Markdown
          files are kept.
        </li>
        <li>
          Old Word files (<code>.doc</code>) are not supported. Save the file
          as <code>.docx</code> first.
        </li>
      </ul>
      <p>
        The note&apos;s title is taken from a <code>title:</code> line in the
        file&apos;s front matter or from a top-level heading on its first
        line. If the file has neither, the file name is used.
      </p>

      <H3>Clean up a PDF with AI</H3>
      <p>
        Text taken out of a PDF often loses its headings, lists and tables.
        Turn on <strong>Clean up PDFs with AI</strong> in the import dialog to
        have them rebuilt. It is slower and works best for PDFs of a few
        pages.
      </p>
      <Callout>
        Cleaning up a PDF counts toward your{" "}
        <Link href="/guides/ask-notepal-ai#ai-usage">AI usage</Link>. If
        you have reached the day&apos;s limit the import still works, and the note keeps the
        extracted text as it is.
      </Callout>

      <H2>Export one note</H2>
      <Steps>
        <Step>Open the note.</Step>
        <Step>
          Open the <strong>...</strong> menu at the top right and choose{" "}
          <strong>Export</strong>.
        </Step>
        <Step>
          Choose <strong>Markdown</strong> for a <code>.md</code> file,{" "}
          <strong>Word</strong> for a <code>.docx</code> file, or{" "}
          <strong>PDF</strong>.
        </Step>
      </Steps>
      <Screenshot
        shot={noteExportMenu}
        caption="Export in a note&apos;s menu."
      />
      <p>
        PDF opens your browser&apos;s print dialog. Choose{" "}
        <strong>Save as PDF</strong> as the destination there.
      </p>

      <H2>Export everything</H2>
      <Steps>
        <Step>
          Open <strong>Settings</strong> from the menu under your name in the
          sidebar, and go to <strong>Data</strong>.
        </Step>
        <Step>
          Next to <strong>Export all content</strong>, choose{" "}
          <strong>Export</strong>.
        </Step>
      </Steps>
      <p>
        You get a <code>.zip</code> with every note as a Markdown file, in the
        same folders as in NotePal, plus your flashcard decks and quizzes.
      </p>
    </>
  ),
};
