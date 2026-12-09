import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { noteAskAi, noteSlashMenu } from "./images";

export const writeAndFormatNotes: Guide = {
  slug: "write-and-format-notes",
  title: "Write and format a note",
  summary:
    "Create a note, add headings, lists and code with the slash menu or Markdown shortcuts, edit text with Ask AI, and link notes to each other.",
  category: "notes",
  cover: noteSlashMenu,
  related: ["organize-notes", "import-and-export-notes", "ask-notepal-ai"],
  body: (
    <>
      <p>
        A note is a page of text with a title. Its content is stored as
        Markdown, and it is saved as you type, so there is no save button.
      </p>

      <H2>Create a note</H2>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>Blank document</strong>. To create it inside a folder, use
          the <strong>+</strong> button on the folder&apos;s row instead.
        </Step>
        <Step>
          Type a title where it says <strong>Untitled</strong>.
        </Step>
        <Step>
          Hover over the title and choose <strong>Add icon</strong> if you
          want an emoji next to the note&apos;s name in the sidebar.
        </Step>
      </Steps>

      <H2>Add blocks with the slash menu</H2>
      <p>
        Type <code>/</code> on a line to open the menu of blocks, then keep
        typing to filter it and press <kbd>Enter</kbd>. The blocks are:
      </p>
      <ul>
        <li>Text</li>
        <li>Heading 1, Heading 2 and Heading 3</li>
        <li>Bullet List, Numbered List and To-do List</li>
        <li>Quote</li>
        <li>Code</li>
      </ul>
      <Screenshot
        shot={noteSlashMenu}
        caption="The slash menu in a note. Each block has its Markdown shortcut on the right."
      />

      <H2>Use Markdown shortcuts</H2>
      <p>
        You can also type Markdown and the editor formats it as you go. Type
        the characters at the start of a line, then a space:
      </p>
      <ul>
        <li>
          <code>#</code>, <code>##</code> or <code>###</code> for a heading
        </li>
        <li>
          <code>-</code> for a bullet list and <code>1.</code> for a numbered
          list
        </li>
        <li>
          <code>[ ]</code> for a to-do item
        </li>
        <li>
          <code>&gt;</code> for a quote
        </li>
        <li>
          <code>```</code> for a code block
        </li>
      </ul>

      <H2>Format selected text</H2>
      <p>
        Select some text and a toolbar appears above it. From it you can
        change the block type, add a link, and make the text bold, italic,
        strikethrough or inline code.
      </p>

      <H2>Edit text with Ask AI</H2>
      <Steps>
        <Step>
          Select the text you want changed and choose <strong>Ask AI</strong>{" "}
          in the toolbar.
        </Step>
        <Step>
          Pick <strong>Improve writing</strong>, <strong>Fix grammar</strong>,{" "}
          <strong>Make shorter</strong> or <strong>Make longer</strong>, or
          type your own instruction and press <kbd>Enter</kbd>. The menu also
          has <strong>Continue writing</strong>.
        </Step>
        <Step>
          Read the result. Choose <strong>Replace selection</strong> or{" "}
          <strong>Insert below</strong> to use it, type another instruction to
          change it, or choose <strong>Discard</strong>.
        </Step>
      </Steps>
      <Screenshot
        shot={noteAskAi}
        caption="The Ask AI menu for the selected text. The side chat is open on the right."
      />
      <Callout>
        Each Ask AI edit counts toward your{" "}
        <Link href="/guides/ask-notepal-ai#ai-usage">AI usage</Link>. Your
        note does not change until you choose Replace selection or Insert
        below.
      </Callout>

      <H2>Link one note to another</H2>
      <p>
        Type <code>@</code> or <code>[[</code> and start typing a note&apos;s
        name, then pick it from the list. If no note has that name, the list
        offers to create one. The link opens the other note when clicked.
      </p>
      <p>
        A note that other notes link to shows a count of backlinks under its
        title. Click it to see which notes link here. The note&apos;s{" "}
        <strong>...</strong> menu has <strong>Local graph</strong>, which
        draws the notes it links to and the notes that link to it, and{" "}
        <strong>Graph</strong> in the sidebar draws every note.
      </p>

      <H2>Ask about the note in a side chat</H2>
      <p>
        The chat button at the top right of a note opens a panel where you can
        ask NotePal AI about that note. See{" "}
        <Link href="/guides/ask-notepal-ai">Ask NotePal AI about your notes</Link>
        .
      </p>
    </>
  ),
};
