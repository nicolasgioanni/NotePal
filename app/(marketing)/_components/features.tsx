import { Eyebrow, Frame, SectionHeading } from "./section";
import { FeatureNav } from "./feature-nav";
import { Reveal } from "./reveal";
import {
  AiChatVisual,
  AskAiVisual,
  AttemptsVisual,
  ChatHistoryVisual,
  DeckListVisual,
  GenerateDeckVisual,
  LinkVisual,
  MentionVisual,
  QuestionTypesVisual,
  SlashMenuVisual,
} from "./mock/feature-visuals";
import { QuizDemo } from "./mock/quiz-demo";
import { StudyDemo } from "./mock/study-demo";

interface Feature {
  id: string;
  /** Short name used in the side list. */
  label: string;
  lead: string;
  rest: string;
  visual: React.ReactNode;
  details: { title: string; body: string; visual: React.ReactNode }[];
}

const features: Feature[] = [
  {
    id: "chat",
    label: "Ask",
    lead: "Chat with your notes.",
    rest: "Ask a question and NotePal AI searches your notes, then answers with links to the notes it used.",
    visual: <AiChatVisual />,
    details: [
      {
        title: "Mention a note",
        body: "Type @ to add a note, deck or quiz to your question.",
        visual: <MentionVisual />,
      },
      {
        title: "Chat history",
        body: "Past chats are saved in the sidebar.",
        visual: <ChatHistoryVisual />,
      },
    ],
  },
  {
    id: "editor",
    label: "Write",
    lead: "A block editor.",
    rest: "Slash commands, Markdown shortcuts, and AI that can improve, shorten, lengthen or fix selected text.",
    visual: <AskAiVisual />,
    details: [
      {
        title: "Slash commands",
        body: "Type / to add headings, lists, to-dos, quotes and code.",
        visual: <SlashMenuVisual />,
      },
      {
        title: "Note links",
        body: "Type @ or [[ to link to another note. Backlinks show which notes link to the one you are on.",
        visual: <LinkVisual />,
      },
    ],
  },
  {
    id: "flashcards",
    label: "Memorise",
    lead: "Flashcards with a study mode.",
    rest: "Flip each card, mark it Got it or Still learning, and repeat the ones you missed.",
    visual: <StudyDemo />,
    details: [
      {
        title: "From a note or a topic",
        body: "Generate a deck from a note or from a topic you type in.",
        visual: <GenerateDeckVisual />,
      },
      {
        title: "Edit any card",
        body: "Change, add or delete cards after they are generated.",
        visual: <DeckListVisual />,
      },
    ],
  },
  {
    id: "quizzes",
    label: "Test",
    lead: "Quizzes from your notes.",
    rest: "Answer one question at a time and see the correct answer and an explanation after each.",
    visual: <QuizDemo />,
    details: [
      {
        title: "Five question types",
        body: "Multiple choice, true/false, multiple select, fill in the blank, and short answers graded by AI.",
        visual: <QuestionTypesVisual />,
      },
      {
        title: "Attempt history",
        body: "Each attempt is saved, with a chart of your scores over time.",
        visual: <AttemptsVisual />,
      },
    ],
  },
];

const navItems = features.map(({ id, label }) => ({ id, label }));

function FeatureBlock({ id, label, lead, rest, visual, details }: Feature) {
  return (
    <article
      id={id}
      className="scroll-mt-14"
    >
      <Reveal className="px-6 py-12 sm:px-10 sm:py-16">
        <p className="mb-3 text-sm font-medium text-brand lg:hidden">{label}</p>
        <SectionHeading
          as="h3"
          lead={lead}
          rest={rest}
          className="max-w-[560px]"
        />
      </Reveal>

      <div className="lp-dots border-y bg-sidebar/60 px-4 py-10 sm:px-10 sm:py-14">
        <Reveal>{visual}</Reveal>
      </div>

      <div className="grid divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {details.map(({ title, body, visual }, index) => (
          <Reveal
            key={title}
            delay={index * 80}
            className="flex flex-col px-6 py-8 sm:px-10 sm:py-10"
          >
            <h4 className="text-[15px] font-semibold">{title}</h4>
            <p className="mt-1 max-w-[320px] text-sm text-muted-foreground">
              {body}
            </p>
            <div className="flex min-h-[250px] flex-1 items-center pt-8">
              {visual}
            </div>
          </Reveal>
        ))}
      </div>
    </article>
  );
}

export const Features = () => {
  return (
    <section
      id="features"
      className="scroll-mt-14 border-t"
    >
      <Frame>
        <Reveal className="px-6 py-16 sm:px-10 sm:py-24">
          <Eyebrow>Features</Eyebrow>
          <SectionHeading
            lead="Notes, chat, flashcards and quizzes."
            rest="Each one works from the notes you write."
            className="mt-5 max-w-[640px]"
          />
        </Reveal>

        <div className="border-t lg:grid lg:grid-cols-[200px_minmax(0,1fr)]">
          <FeatureNav items={navItems} />
          <div className="divide-y lg:border-l">
            {features.map((feature) => (
              <FeatureBlock
                key={feature.id}
                {...feature}
              />
            ))}
          </div>
        </div>
      </Frame>
    </section>
  );
};
