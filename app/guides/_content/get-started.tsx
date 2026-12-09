import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { gettingStarted, home, newMenu } from "./images";

export const getStarted: Guide = {
  slug: "get-started",
  title: "Get started with NotePal",
  summary:
    "Open NotePal with a demo account or your own, see what is in the sidebar, and write your first note.",
  category: "get-started",
  cover: home,
  related: ["write-and-format-notes", "flashcards", "ask-notepal-ai"],
  body: (
    <>
      <p>
        NotePal is a study notebook. You write notes, ask NotePal AI questions
        about them, and turn them into flashcard decks and quizzes. This guide
        covers the first few minutes.
      </p>
      <Screenshot
        shot={home}
        caption="Home in a demo account, with the sidebar on the left."
      />

      <H2>Try the demo or sign in</H2>
      <p>There are two ways in:</p>
      <ul>
        <li>
          <strong>Try the demo.</strong> Choose <strong>Try the demo</strong>{" "}
          on the <Link href="/">home page</Link>. NotePal creates a temporary
          account with sample notes, a flashcard deck and a quiz, and opens
          it. There is nothing to fill in.
        </li>
        <li>
          <strong>Sign in.</strong> Choose <strong>Sign in</strong>. Enter
          your email and choose <strong>Continue</strong> to get a sign-in
          link by email, or choose <strong>Continue with Google</strong>. The
          first time, NotePal asks for your name.
        </li>
      </ul>
      <Callout>
        A demo account is deleted 24 hours after it was created, with
        everything in it. Sign in with your email or Google for notes you want
        to keep.
      </Callout>

      <H2>What is in the sidebar</H2>
      <p>
        The sidebar is on the left. On a phone, open it with the menu button
        at the top. From top to bottom it has:
      </p>
      <ul>
        <li>
          <strong>Home</strong> and <strong>Chat</strong> tabs. Home shows
          your pages; Chat lists your past chats with NotePal AI.
        </li>
        <li>
          <strong>Search</strong>, <strong>Home</strong>, <strong>New</strong>{" "}
          and <strong>New chat</strong>. <strong>New</strong> opens a menu for
          making a note, a folder, a flashcard deck or a quiz, importing files
          and recording a lecture.
        </li>
        <li>
          <strong>Favorites</strong>, for the pages you have marked as
          favorites.
        </li>
        <li>
          <strong>Insights</strong>, with <strong>Study stats</strong> and{" "}
          <strong>Graph</strong>.
        </li>
        <li>
          <strong>Documents</strong>, with your folders, notes, flashcard
          decks and quizzes.
        </li>
        <li>
          <strong>Trash</strong> and your <strong>AI usage</strong> left for
          the day, at the bottom.
        </li>
      </ul>
      <p>
        Your name at the top of the sidebar opens a menu with{" "}
        <strong>Settings</strong> and <strong>Log out</strong>.
      </p>

      <H2>Write your first note</H2>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>Blank document</strong>. The note opens straight away.
        </Step>
        <Step>
          Type a title where it says <strong>Untitled</strong>.
        </Step>
        <Step>
          Click below the title and start typing. Type <code>/</code> to pick
          a block such as a heading, a list or a to-do list.
        </Step>
      </Steps>
      <Screenshot
        shot={newMenu}
        caption="The New menu in the sidebar."
      />
      <p>
        The note is saved as you type. For everything the editor can do, see{" "}
        <Link href="/guides/write-and-format-notes">
          Write and format a note
        </Link>
        .
      </p>

      <H2>Use the Getting started checklist</H2>
      <p>
        A new account has a <strong>Getting started</strong> card at the
        bottom of the sidebar. It lists eight things to try, such as asking a
        question on Home, studying a flashcard deck and publishing a note.
      </p>
      <Screenshot
        shot={gettingStarted}
        caption="The Getting started list, opened from its card in the sidebar."
      />
      <ul>
        <li>
          Choose <strong>Show me</strong> next to an item to be taken to the
          control it is about.
        </li>
        <li>An item is ticked when you do it. You can also tick it yourself.</li>
        <li>
          Choose <strong>Take the tour</strong> to be shown the main parts of
          the app one at a time.
        </li>
        <li>
          Choose <strong>Hide</strong> to put the card away. To bring it back,
          open <strong>Settings &gt; Preferences</strong> and turn on{" "}
          <strong>Show getting started checklist</strong>.
        </li>
      </ul>
    </>
  ),
};
