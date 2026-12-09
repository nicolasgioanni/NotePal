import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { deckPage, deckStudy } from "./images";

export const flashcards: Guide = {
  slug: "flashcards",
  title: "Make and study flashcards",
  summary:
    "Generate a flashcard deck from one note, several notes, a folder or a topic, edit the cards, and study them one at a time.",
  category: "study",
  cover: deckPage,
  related: ["quizzes", "publish-to-the-web", "organize-notes"],
  body: (
    <>
      <H2>Generate a deck</H2>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>New flashcards</strong>.
        </Step>
        <Step>
          Choose what the cards are made from. On the <strong>Notes</strong>{" "}
          tab, choose <strong>Select notes or a folder</strong> and tick up to
          30 notes, or a folder to use every note in it and its subfolders. On
          the <strong>Custom</strong> tab, type a topic instead.
        </Step>
        <Step>
          Choose how many cards you want: <strong>Auto</strong>, 5, 10, 15 or
          20.
        </Step>
        <Step>
          Choose <strong>Generate</strong>. The new deck opens when it is
          ready.
        </Step>
      </Steps>
      <p>There are shortcuts to the same page with the source already chosen:</p>
      <ul>
        <li>
          A folder&apos;s <strong>...</strong> menu has{" "}
          <strong>Make flashcards</strong>.
        </li>
        <li>
          With a note open, press <kbd>⌘K</kbd> or <kbd>Ctrl+K</kbd> and
          choose <strong>Make flashcards from this note</strong>.
        </li>
      </ul>
      <Callout>
        Generating a deck counts toward your{" "}
        <Link href="/guides/ask-notepal-ai#ai-usage">AI usage</Link>. If
        the notes you picked are very
        long, the longest ones are shortened before the cards are written, and
        NotePal tells you when that happened.
      </Callout>

      <H2>Edit the cards</H2>
      <p>
        The deck&apos;s page lists every card. Choose{" "}
        <strong>Show answers</strong> to see the backs as well as the fronts.
      </p>
      <Screenshot
        shot={deckPage}
        caption="A deck. The answers are blurred until you choose Show answers."
      />
      <ul>
        <li>
          Choose <strong>Add flashcard</strong> and fill in{" "}
          <strong>Front</strong> and <strong>Back</strong> to write a card
          yourself.
        </li>
        <li>
          Use the edit button on a card to change its text or to delete it.
        </li>
        <li>Click the deck&apos;s title to rename it.</li>
      </ul>

      <H2>Study the deck</H2>
      <Steps>
        <Step>
          On the deck&apos;s page, turn on <strong>Shuffle</strong> if you
          want the cards in a random order, then choose{" "}
          <strong>Start studying</strong>.
        </Step>
        <Step>
          Read the question and try to answer it, then click the card or press{" "}
          <kbd>Space</kbd> to flip it.
        </Step>
        <Step>
          Choose <strong>Got it</strong> if you knew the answer, or{" "}
          <strong>Still learning</strong> if you did not. The next card comes
          up.
        </Step>
        <Step>
          At the end of the round, NotePal shows how many cards you knew.
          Choose the button that names the cards you missed, such as{" "}
          <strong>Study 3 missed cards</strong>, to go through only the ones
          you did not mark as Got it, or <strong>Restart</strong> to start
          over.
        </Step>
      </Steps>
      <Screenshot
        shot={deckStudy}
        caption="Study mode, with the first card flipped to its answer."
      />
      <p>
        Keyboard shortcuts while studying: <kbd>Space</kbd> flips the card,{" "}
        <kbd>←</kbd> and <kbd>→</kbd> go to the previous and next card,{" "}
        <kbd>1</kbd> marks Got it and <kbd>2</kbd> marks Still learning. On a
        touch screen, tap to flip and swipe to move.
      </p>
      <p>
        A study session is not saved, so each time you start from the first
        card. The number of cards you study each day is counted on the{" "}
        <strong>Study stats</strong> page.
      </p>

      <H2>Next steps</H2>
      <p>
        To test yourself with questions that are scored, see{" "}
        <Link href="/guides/quizzes">Make a quiz and review your results</Link>
        .
      </p>
    </>
  ),
};
