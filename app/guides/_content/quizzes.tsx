import Link from "next/link";
import { Callout, Step, Steps } from "@/app/docs/_components/blocks";
import { H2 } from "@/app/docs/_components/doc-page";
import type { Guide } from "../_components/guide";
import { Screenshot } from "../_components/screenshot";
import { quizPage, quizResults, studyStats } from "./images";

export const quizzes: Guide = {
  slug: "quizzes",
  title: "Make a quiz and review your results",
  summary:
    "Generate a quiz from your notes or a topic, answer it one question at a time, see what you got wrong and why, and follow your scores over time.",
  category: "study",
  cover: quizPage,
  related: ["flashcards", "ask-notepal-ai", "publish-to-the-web"],
  body: (
    <>
      <H2>Generate a quiz</H2>
      <Steps>
        <Step>
          In the sidebar, choose <strong>New</strong>, then{" "}
          <strong>New quiz</strong>.
        </Step>
        <Step>
          Choose what the questions are made from. On the{" "}
          <strong>Notes</strong> tab, pick up to 30 notes or a folder. On the{" "}
          <strong>Custom</strong> tab, type a topic.
        </Step>
        <Step>
          Choose how many questions you want: <strong>Auto</strong>, 5, 10, 15
          or 20.
        </Step>
        <Step>
          Under <strong>Question types</strong>, turn off any type you do not
          want. All five are on to begin with: multiple choice, true / false,
          multiple select, fill in the blank and short answer.
        </Step>
        <Step>
          Choose <strong>Generate</strong>. The quiz opens when it is ready.
        </Step>
      </Steps>
      <Callout>
        Generating a quiz counts toward your{" "}
        <Link href="/guides/ask-notepal-ai#ai-usage">AI usage</Link>. A
        folder&apos;s{" "}
        <strong>...</strong> menu has <strong>Make a quiz</strong>, which
        opens the same page with that folder already picked.
      </Callout>

      <H2>Edit the questions</H2>
      <p>
        The quiz page lists its questions. Choose <strong>Show answers</strong>{" "}
        to see the correct answers. Use the edit button on a question to
        change its text, type or answers, and <strong>Add question</strong> to
        write one of any type yourself.
      </p>
      <Screenshot
        shot={quizPage}
        caption="A quiz: its question types, your scores, and the options for the next attempt."
      />

      <H2>Take the quiz</H2>
      <Steps>
        <Step>
          On the quiz page, choose <strong>Start quiz</strong>. Before you
          do, you can turn on <strong>Shuffle questions</strong> and{" "}
          <strong>Shuffle answers</strong>.
        </Step>
        <Step>
          Answer the question and choose <strong>Check</strong>. NotePal
          shows whether you were right and what the correct answer is, with an
          explanation when the question has one.
        </Step>
        <Step>
          Choose <strong>Next</strong> to move on, and <strong>Finish</strong>{" "}
          after the last question.
        </Step>
      </Steps>
      <p>
        Each answer is saved when you check it. If you leave part-way, the
        quiz page shows <strong>Resume quiz</strong> and you carry on from the
        same question.
      </p>
      <p>
        A short answer is graded by AI, which also writes a line of feedback.
        Grading a short answer counts toward your AI usage.
      </p>

      <H2>Ask why an answer is right or wrong</H2>
      <p>
        After you check a question, choose <strong>Explain</strong>. A chat
        opens that explains the correct answer and what was wrong with yours,
        using the notes the quiz was made from. You can ask follow-up
        questions. Each message counts toward your AI usage. The chat is not saved.
      </p>

      <H2>Review your results</H2>
      <p>
        Finishing a quiz opens its results: your score, then every question
        with your answer and the correct one. From here you can:
      </p>
      <ul>
        <li>
          Show only the questions you got wrong with the{" "}
          <strong>Incorrect</strong> filter.
        </li>
        <li>
          Choose <strong>Retry missed questions</strong> to take the quiz
          again with only those questions.
        </li>
        <li>
          Choose <strong>Explain</strong> on any question, as during the quiz.
        </li>
      </ul>
      <Screenshot
        shot={quizResults}
        caption="The results of an attempt."
      />
      <p>
        Back on the quiz page, <strong>Missed only</strong> does the same for
        the questions you missed last time. The page also shows your number of
        attempts, your best and last scores and a score trend, and{" "}
        <strong>View history</strong> lists every attempt.
      </p>

      <H2>See your study stats</H2>
      <p>
        Choose <strong>Study stats</strong> under <strong>Insights</strong> in
        the sidebar. The page shows your study streak, the cards you studied,
        quizzes you took and notes you edited, a calendar of activity by day,
        your quiz scores over time, and the questions you miss most often.
      </p>
      <Screenshot
        shot={studyStats}
        caption="The Study stats page."
      />
    </>
  ),
};
