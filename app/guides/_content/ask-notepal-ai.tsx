import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { aiProposedEdit, home } from "./images";

export const askNotepalAi: Guide = {
  slug: "ask-notepal-ai",
  title: "Ask NotePal AI about your notes",
  summary:
    "Ask questions across all your notes or about one note, see which notes an answer came from, accept or reject the changes it proposes, and save your own commands as skills.",
  category: "notepal-ai",
  cover: aiProposedEdit,
  related: ["write-and-format-notes", "flashcards", "connect-other-apps"],
  body: (
    <>
      <p>
        NotePal AI is a chat that can search and read your notes, flashcard
        decks and quizzes. It can also create, change and delete notes,
        decks, quizzes and folders. Unless you choose otherwise, it asks
        before it changes anything.
      </p>

      <H2>Ask a question on Home</H2>
      <Steps>
        <Step>
          Choose <strong>Home</strong> or <strong>New chat</strong> in the
          sidebar.
        </Step>
        <Step>
          Type your question in the message box and press <kbd>Enter</kbd>.
          The buttons under the box, such as <strong>Summarize a note</strong>{" "}
          and <strong>Quiz me</strong>, fill in a question for you.
        </Step>
        <Step>
          Read the answer. Above it, a line such as{" "}
          <strong>Read 3 notes</strong> opens the list of notes it used, and
          each one is a link to the note.
        </Step>
      </Steps>
      <Screenshot
        shot={home}
        caption="The message box on Home, with the suggestion buttons under it."
      />
      <p>
        Keep typing in the same chat to ask follow-up questions. Your chats
        are saved: the <strong>Chat</strong> tab of the sidebar lists them,
        and each one can be renamed or deleted from its menu.
      </p>

      <H2>Point it at specific notes</H2>
      <p>
        NotePal AI searches your notes on its own, but you can tell it which
        ones to use:
      </p>
      <ul>
        <li>
          Type <code>@</code> in the message box and pick a note, deck or
          quiz to mention it.
        </li>
        <li>
          Choose <strong>Add notes as context</strong> in the message box to
          attach notes. A message can have up to 5.
        </li>
      </ul>

      <H2>Chat beside a note</H2>
      <p>
        With a note open, choose the chat button at the top right. The panel
        that opens is NotePal AI with that note given to every answer, so you
        can ask about &quot;this note&quot; without naming it. It can still
        use your other notes.
      </p>
      <p>
        Each note keeps its own list of chats. <strong>Open in NotePal AI</strong>{" "}
        opens the same chat as a full page.
      </p>

      <H2>Accept or reject a change</H2>
      <p>
        Ask NotePal AI to change something, for example &quot;shorten the
        introduction of my Photosynthesis note&quot; or &quot;make a note
        about cell division&quot;. It does not make the change itself. It
        shows what it wants to do in the chat. A change to a note&apos;s text
        is a <strong>Proposed edit</strong>, with the removed and added text
        marked.
      </p>
      <ul>
        <li>
          Choose <strong>Accept</strong> to make the change.
        </li>
        <li>
          Choose <strong>Reject</strong> to leave everything as it is.
        </li>
      </ul>
      <p>
        This covers everything it can change: creating a note, deck, quiz or
        folder, editing or adding to a note, renaming, moving, setting an
        icon, adding to Favorites and deleting.
      </p>
      <Screenshot
        shot={aiProposedEdit}
        caption="A proposed edit in a chat. Removed text is red and added text is green."
      />
      <p>
        The menu next to <strong>+</strong> in the message box sets this.{" "}
        <strong>Ask before editing</strong> is what a new account starts
        with. With <strong>Accept edits automatically</strong>, NotePal AI
        makes each change right away and lists what it did in the chat.
      </p>

      <H2>Save a command as a skill</H2>
      <p>
        A skill is a set of instructions you write once and run by name, such
        as turning a note into Cornell notes.
      </p>
      <Steps>
        <Step>
          Open <strong>Settings &gt; Skills</strong> and choose{" "}
          <strong>New skill</strong>.
        </Step>
        <Step>
          Give it a short name, a one-line description, and the instructions
          NotePal AI should follow. The instructions are written in Markdown.
        </Step>
        <Step>
          In the message box, type <code>/</code>, pick the skill, add any
          text it should work on, and send.
        </Step>
      </Steps>
      <p>
        A new account has no skills. A demo account starts with a few to try.
      </p>

      <H2>Choose a model</H2>
      <p>
        The message box has a model menu. <strong>Auto</strong> lets NotePal
        pick. The menu also lists providers, and each one opens into its
        models. Every model has a multiplier, such as ×0.15 or ×1.5: a model
        with a higher multiplier uses your daily AI usage faster.
      </p>
      <p>
        If you save your own OpenAI, Anthropic or Google API key in{" "}
        <strong>Settings &gt; Your own keys</strong>, that provider&apos;s
        models appear in the menu too. They are billed to your account with
        the provider and do not count as AI usage. The docs have more on{" "}
        <Link href="/docs/models">models and your own keys</Link>.
      </p>

      <H2>AI usage</H2>
      <p>
        Every AI feature in NotePal counts toward one daily limit: chat, Ask
        AI in the editor, generating flashcards and quizzes, grading and
        explaining quiz answers, lecture notes and PDF clean-up.
      </p>
      <ul>
        <li>
          The limit is shown as a percentage. It starts at 100% and goes
          down as you use AI. A longer request, such as one that reads many
          notes or writes a long answer, uses more.
        </li>
        <li>
          It goes back to 100% at 00:00 UTC. What you did not use does not
          carry over.
        </li>
        <li>
          The percentage left is shown at the bottom of the sidebar and in{" "}
          <strong>Settings &gt; NotePal AI</strong>, which also lists about
          how much each feature uses.
        </li>
      </ul>
      <Callout>
        At 0%, an AI feature says when the limit resets. Writing, organizing
        and studying without AI do not count. How usage is worked out is in
        the docs under{" "}
        <Link href="/docs/usage">AI usage and rate limits</Link>.
      </Callout>
    </>
  ),
};
