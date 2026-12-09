import type { Metadata } from "next";
import { Bento } from "./_components/bento";
import { BuiltWith } from "./_components/built-with";
import { Cta } from "./_components/cta";
import { Features } from "./_components/features";
import { Hero } from "./_components/hero";
import { Workflow } from "./_components/workflow";

export const metadata: Metadata = {
  title: "NotePal: the AI study notebook",
  description:
    "Write or import your notes, ask an AI chat questions across all of them, and turn any note into flashcards and quizzes. Try the demo with no sign-up.",
};

const MarketingPage = () => {
  return (
    <>
      <Hero />
      <BuiltWith />
      <Features />
      <Bento />
      <Workflow />
      <Cta />
    </>
  );
};

export default MarketingPage;
