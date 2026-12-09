import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { searchMenu, sidebarRowMenu } from "./images";

export const organizeNotes: Guide = {
  slug: "organize-notes",
  title: "Organize notes with folders, favorites and search",
  summary:
    "Group pages in folders, move and reorder them, keep the ones you use most in Favorites, find anything with search, and restore pages from Trash.",
  category: "notes",
  cover: searchMenu,
  related: ["write-and-format-notes", "import-and-export-notes", "flashcards"],
  body: (
    <>
      <p>
        Notes, flashcard decks and quizzes are all listed under{" "}
        <strong>Documents</strong> in the sidebar. This guide calls any of
        them a page.
      </p>

      <H2>Create a folder</H2>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>New folder</strong>.
        </Step>
        <Step>
          The folder is added as <strong>Untitled</strong>. Open the{" "}
          <strong>...</strong> menu on its row and choose{" "}
          <strong>Rename</strong> to name it.
        </Step>
        <Step>
          To add to it, use the <strong>+</strong> button on the
          folder&apos;s row. It can create a note or another folder inside,
          import files into the folder, or record a lecture into it.
        </Step>
      </Steps>
      <p>
        Folders can be nested. Click a folder to open or close it.
      </p>

      <H2>Move and reorder pages</H2>
      <p>There are two ways to move a page or a folder:</p>
      <ul>
        <li>
          <strong>Drag it.</strong> Drop it on the top or bottom edge of
          another row to place it before or after that row. A blue line shows
          where it will land. Drop it on the middle of a folder to move it
          inside. On a touch screen, press and hold a row to start dragging.
        </li>
        <li>
          <strong>Use the menu.</strong> Open the <strong>...</strong> menu on
          the row, choose <strong>Move to...</strong>, and pick a folder or{" "}
          <strong>Top level</strong>.
        </li>
      </ul>
      <Screenshot
        shot={sidebarRowMenu}
        caption="The menu of a note inside the Biology 101 folder."
      />
      <p>
        The same menu has <strong>Rename</strong> and{" "}
        <strong>Move to trash</strong>. A folder&apos;s menu also has{" "}
        <strong>Make flashcards</strong> and <strong>Make a quiz</strong>,
        which use every note in the folder.
      </p>

      <H2>Add a page to Favorites</H2>
      <p>
        Open a row&apos;s <strong>...</strong> menu and choose{" "}
        <strong>Add to favorites</strong>, or click the star at the top of an
        open page. Favorites are listed in their own section of the sidebar,
        above your documents. Choose{" "}
        <strong>Remove from favorites</strong> to take a page off the list.
      </p>

      <H2>Find a page with search</H2>
      <p>
        Choose <strong>Search</strong> in the sidebar, or press{" "}
        <kbd>⌘K</kbd> on a Mac or <kbd>Ctrl+K</kbd> on Windows and Linux. Type
        part of a name to find notes, flashcard decks, quizzes and chats, and
        press <kbd>Enter</kbd> to open the selected one. Before you type, the
        menu lists pages you opened recently.
      </p>
      <Screenshot
        shot={searchMenu}
        caption="Search before anything is typed: recent pages, then commands."
      />
      <p>
        The same menu runs commands. You can create a page, go to Home, Trash
        or Study stats, switch between the light and dark theme, or export the
        open note. Once you have typed something, it also offers to send your
        text to NotePal AI as a question.
      </p>

      <H2>Restore or delete pages in Trash</H2>
      <p>
        <strong>Move to trash</strong> does not delete a page for good. To get
        one back:
      </p>
      <Steps>
        <Step>
          Choose <strong>Trash</strong> at the bottom of the sidebar.
        </Step>
        <Step>
          Find the page. There is a search box at the top of the list.
        </Step>
        <Step>
          Choose <strong>Restore</strong> on its row. Choose{" "}
          <strong>Delete permanently</strong> to remove it for good instead.
        </Step>
      </Steps>
      <Callout kind="warning">
        Pages that have been in Trash for more than 30 days are deleted
        automatically. <strong>Empty trash</strong> deletes everything in it
        at once. Neither can be undone.
      </Callout>
    </>
  ),
};
