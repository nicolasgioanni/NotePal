import { PenLine, Sparkles, Target, type LucideIcon } from "lucide-react";
import { Eyebrow, Frame, SectionHeading } from "./section";
import { Reveal } from "./reveal";

const steps: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: PenLine,
    title: "Write",
    body: "Write notes in the editor, or import PDF, Word and Markdown files.",
  },
  {
    icon: Sparkles,
    title: "Ask and generate",
    body: "Ask the AI chat about your notes, and generate a flashcard deck or a quiz from any note.",
  },
  {
    icon: Target,
    title: "Practise",
    body: "Study the flashcards, take the quiz, and review your past attempts.",
  },
];

export const Workflow = () => {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-14 border-t"
    >
      <Frame>
        <Reveal className="px-6 py-16 sm:px-10 sm:py-24">
          <Eyebrow>How it works</Eyebrow>
          <SectionHeading
            lead="Write, generate, practise."
            rest="Take notes, turn them into flashcards and quizzes, then study."
            className="mt-5 max-w-[640px]"
          />
        </Reveal>

        <ol className="grid divide-y border-t md:grid-cols-3 md:divide-x md:divide-y-0">
          {steps.map(({ icon: Icon, title, body }, index) => (
            <li key={title}>
              <Reveal
                delay={index * 80}
                className="px-6 py-10 sm:px-10"
              >
                <div className="flex items-center gap-x-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border bg-sidebar text-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold tracking-[-0.01em]">
                  {title}
                </h3>
                <p className="mt-1.5 max-w-[320px] text-sm leading-6 text-muted-foreground">
                  {body}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Frame>
    </section>
  );
};
