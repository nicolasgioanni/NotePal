import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { lectureDialog } from "./images";

export const lectureNotes: Guide = {
  slug: "lecture-notes",
  title: "Turn a lecture recording into a note",
  summary:
    "Record a lecture in your browser or upload an audio file. NotePal transcribes it and writes it up as a note, with the transcript underneath.",
  category: "notes",
  cover: lectureDialog,
  related: ["write-and-format-notes", "flashcards", "quizzes"],
  body: (
    <>
      <p>
        A lecture note has two parts: study notes written from what was said,
        and below them the full transcript under a{" "}
        <strong>Transcript</strong> heading. It is an ordinary note, so you
        can edit it, make flashcards from it, or ask NotePal AI about it.
      </p>
      <Screenshot
        shot={lectureDialog}
        caption="The Record lecture dialog."
      />

      <H2>Record a lecture</H2>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>Record lecture</strong>.
        </Step>
        <Step>
          Check <strong>Add to</strong>, which is the folder the note will go
          in.
        </Step>
        <Step>
          Choose <strong>Start recording</strong> and allow the browser to use
          your microphone if it asks.
        </Step>
        <Step>
          The dialog closes and a bar at the top of the app shows{" "}
          <strong>Recording lecture</strong> with the time so far. You can
          keep using NotePal while it records. Use the pause button on the bar
          to pause and resume.
        </Step>
        <Step>
          When the lecture is over, choose the close button on the bar, then{" "}
          <strong>Create note</strong>. Choose <strong>Discard</strong>{" "}
          instead to throw the recording away.
        </Step>
      </Steps>
      <p>
        The bar shows the progress while the audio is transcribed and the note
        is written. A long lecture can take a minute or two.
      </p>

      <H2>Upload a recording</H2>
      <Steps>
        <Step>
          Choose <strong>New</strong>, then <strong>Record lecture</strong>.
        </Step>
        <Step>
          Drop an audio file on <strong>Upload audio</strong>, or click it and
          pick a file.
        </Step>
        <Step>
          Wait while the audio is uploaded, transcribed and written up. You
          can close the dialog in the meantime.
        </Step>
      </Steps>

      <H2>Limits</H2>
      <ul>
        <li>
          A lecture can be up to 30 minutes long. Recording stops when it
          reaches 30 minutes.
        </li>
        <li>
          Uploaded files can be MP3, M4A, WAV, WebM, Ogg or FLAC, up to 50 MB.
        </li>
        <li>
          Recording needs a browser that can record audio. If yours cannot,
          the dialog says so and you can still upload a file.
        </li>
        <li>
          The audio is sent to OpenAI to be transcribed. It is not saved in
          NotePal.
        </li>
      </ul>
      <Callout>
        A lecture counts toward your{" "}
        <Link href="/guides/ask-notepal-ai#ai-usage">AI usage</Link> for
        each part of the audio that is transcribed, and more for writing the
        note. A recording made in NotePal is split into parts of up to 5
        minutes. An uploaded file larger than 4 MB is split into parts of just
        under 2 minutes, so it uses more than a recording of the same length. If you reach
        the day&apos;s limit before the note is written, the transcript is
        saved on its own.
      </Callout>
    </>
  ),
};
