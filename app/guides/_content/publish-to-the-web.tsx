import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { sharePopover } from "./images";

export const publishToTheWeb: Guide = {
  slug: "publish-to-the-web",
  title: "Publish a note, deck or quiz to the web",
  summary:
    "Create a public link to a note, a flashcard deck or a quiz. Anyone with the link can read, study or take it without a NotePal account.",
  category: "share-and-connect",
  cover: sharePopover,
  related: ["flashcards", "quizzes", "connect-other-apps"],
  body: (
    <>
      <p>
        Everything in NotePal is private until you publish it. Publishing
        makes one page public at its own link. The rest of your notes stay
        private.
      </p>

      <H2>Publish a page</H2>
      <Steps>
        <Step>Open the note, flashcard deck or quiz.</Step>
        <Step>
          Choose <strong>Share</strong> at the top right.
        </Step>
        <Step>
          Choose <strong>Publish</strong>.
        </Step>
        <Step>
          Choose <strong>Copy</strong> to copy the public link, and send it to
          whoever should see the page.
        </Step>
      </Steps>
      <Screenshot
        shot={sharePopover}
        caption="Share on a note that is not published yet."
      />

      <H2>What visitors can do</H2>
      <ul>
        <li>
          <strong>A note</strong> is view-only. Visitors can read it and
          cannot change it.
        </li>
        <li>
          <strong>A flashcard deck</strong> can be studied card by card.
        </li>
        <li>
          <strong>A quiz</strong> can be taken. Visitors&apos; answers are not
          saved.
        </li>
      </ul>
      <p>
        Visitors do not need to sign in. Changes you make to a published page
        show up on its public link as you make them, so there is nothing to
        publish again.
      </p>
      <Callout>
        Anyone who has the link can open the page. Publish only what you are
        happy for other people to see.
      </Callout>

      <H2>Unpublish a page</H2>
      <Steps>
        <Step>Open the page and choose <strong>Share</strong>.</Step>
        <Step>
          Choose <strong>Unpublish</strong>. The public link stops working.
        </Step>
      </Steps>
    </>
  ),
};
