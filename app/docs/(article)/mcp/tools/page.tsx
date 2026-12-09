import type { Metadata } from "next";
import Link from "next/link";
import { Callout } from "@/app/docs/_components/blocks";
import { DocPage, H2, H3 } from "@/app/docs/_components/doc-page";

export const metadata: Metadata = { title: "Tools and limits" };

type Tool = { action: string; does: string; name: string };

/** The tools by what you would use them for, with something to ask. */
const GROUPS: {
  title: string;
  intro: string;
  prompt: string;
  tools: Tool[];
  know: string[];
}[] = [
  {
    title: "Search and read",
    intro:
      "Find notes by keyword or by title, and read notes, flashcard decks and quizzes. None of these tools changes anything.",
    prompt:
      "Find my notes about photosynthesis and summarize what they say about the Calvin cycle.",
    tools: [
      { action: "Search notes", does: "Keyword search over the titles and text of your notes, with an excerpt of each match.", name: "search_notes" },
      { action: "List notes", does: "Every note: id, title, icon, folder and length.", name: "list_notes" },
      { action: "Read a note", does: "One note as Markdown.", name: "read_note" },
      { action: "List folders", does: "Every folder with its icon, and which folder each one is in.", name: "list_folders" },
      { action: "List study sets", does: "Your flashcard decks and quizzes, with their icon and size.", name: "list_study_sets" },
      { action: "Read a deck", does: "The front and back of each card in one deck.", name: "read_flashcard_deck" },
      { action: "Read a quiz", does: "The questions and answers of one quiz.", name: "read_quiz" },
    ],
    know: [
      "Search matches words literally. A few distinctive keywords work better than a sentence.",
      "A note is returned up to 16,000 characters, a list up to 200 items, and a search up to 6 matches.",
      "Items in the trash are not listed, found or read.",
    ],
  },
  {
    title: "Create and edit",
    intro:
      "Write new notes, add to or change the ones you have, and make flashcard decks and quizzes.",
    prompt:
      "Make a note called \"Krebs cycle\" from this summary, then turn it into ten flashcards.",
    tools: [
      { action: "Create a note", does: "A new note from a title and Markdown.", name: "create_note" },
      { action: "Add to a note", does: "Markdown added to the end of a note. What is there stays.", name: "append_to_note" },
      { action: "Edit a note", does: "Replaces passages of a note with new text.", name: "edit_note" },
      { action: "Create a deck", does: "A flashcard deck from a title and up to 50 cards.", name: "create_flashcard_deck" },
      { action: "Create a quiz", does: "A multiple-choice quiz from a title and up to 30 questions.", name: "create_quiz" },
    ],
    know: [
      "An edit is saved at once. Inside NotePal a change from the AI is a proposal you accept or reject, unless you set the chat to accept edits automatically; through MCP your client asks you before it runs the tool. Keep that confirmation on.",
      "New notes, decks and quizzes are made at the top level. Ask for them to be moved into a folder afterwards.",
    ],
  },
  {
    title: "Organize",
    intro:
      "Make folders, move and rename things, set icons, mark favorites, and delete what you no longer need.",
    prompt:
      "Make a folder called \"Biology 101\", move my photosynthesis and Krebs cycle notes into it, and add both to my favorites.",
    tools: [
      { action: "Create a folder", does: "A folder at the top level or inside another folder.", name: "create_folder" },
      { action: "Move an item", does: "Puts a note, folder, deck or quiz into a folder, or at the top level.", name: "move_item" },
      { action: "Rename an item", does: "Changes the title of a note, folder, deck or quiz.", name: "rename_item" },
      { action: "Set a favorite", does: "Adds a note, deck or quiz to Favorites, or takes it out.", name: "set_favorite" },
      { action: "Set an icon", does: "Sets or removes the emoji icon of a note, folder, deck or quiz.", name: "set_icon" },
      { action: "Delete an item", does: "Moves a note, folder, deck or quiz to the trash.", name: "delete_item" },
    ],
    know: [
      "Nothing is deleted for good. A deleted item stays in the trash for 30 days, and you restore it in the app; there is no tool to restore it.",
      "Deleting a folder takes everything inside it to the trash with it, as one entry.",
      "A folder can't be moved into itself or into a folder inside it, and folders can't be favorites.",
      "An icon is a single emoji. An item without one shows its default icon, and the lists return null for it.",
    ],
  },
];

export default function Tools() {
  return (
    <DocPage
      href="/docs/mcp/tools"
      title="Tools and limits"
      lead="What an assistant connected to NotePal can do, something to ask for each kind of task, and how many calls an account can make."
    >
      <p>
        These are the same tools NotePal AI uses inside the app. An assistant
        often uses several for one request: it searches, reads what it found,
        then writes. None of them counts as AI usage.
      </p>

      {GROUPS.map((group) => (
        <section key={group.title}>
          <H2>{group.title}</H2>
          <p>{group.intro}</p>
          <p>
            <strong>Try a prompt</strong>
          </p>
          <blockquote>{group.prompt}</blockquote>
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>What it does</th>
                <th>Tool name</th>
              </tr>
            </thead>
            <tbody>
              {group.tools.map((tool) => (
                <tr key={tool.name}>
                  <td>{tool.action}</td>
                  <td>{tool.does}</td>
                  <td>
                    <code>{tool.name}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <strong>Things to know</strong>
          </p>
          <ul>
            {group.know.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}

      <H2>Limits</H2>
      <p>
        Each account can make 600 tool calls an hour, of which 120 can be
        calls that change data (everything under Create and edit, and under
        Organize). Over the limit, a tool call returns an error that says when
        to try again. These limits are separate from the{" "}
        <Link href="/docs/usage">REST API&apos;s</Link>.
      </p>
      <Callout>
        If an assistant reaches the limit, ask it to do fewer things at once,
        or wait and ask again.
      </Callout>

      <H2>Questions</H2>
      <H3>Does using MCP count as AI usage?</H3>
      <p>
        No. The tools read and write your workspace without calling a model.
        The assistant you connected does the thinking, on its own plan.
      </p>
      <H3>Can a connected assistant delete my notes for good?</H3>
      <p>
        No. <code>delete_item</code> moves things to the trash, and only you
        can empty it, in the app.
      </p>
      <H3>Can it see my other account data?</H3>
      <p>
        No. It works with notes, folders, flashcard decks and quizzes. It
        can&apos;t read your API keys, your own model keys, your chats with
        NotePal AI, or change your account.
      </p>
      <H3>Is there a tool for something not listed here?</H3>
      <p>
        No. This page lists every tool. The{" "}
        <Link href="/docs/api">REST API</Link> can do a few more things, such
        as replacing the cards of a deck.
      </p>
    </DocPage>
  );
}
