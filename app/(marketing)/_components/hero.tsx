// ui imports
import { ArrowRight } from "lucide-react";
import { AccountActions } from "./account-actions";
import { Frame } from "./section";
import { HeroApp } from "./mock/hero-app";

const delay = (ms: number) => ({ "--lp-delay": `${ms}ms` }) as React.CSSProperties;

export const Hero = () => {
  return (
    <section className="relative overflow-hidden">
      <Frame className="relative">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-6 pt-14 text-center sm:pt-24">
          <a
            href="#chat"
            className="lp-rise group inline-flex h-7 items-center gap-x-2 rounded-full border bg-background pl-1 pr-2.5 text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <span className="flex h-5 items-center rounded-full bg-foreground px-2 font-medium text-background">
              New
            </span>
            Chat with all your notes
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </a>

          <h1 className="mt-6 text-balance text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl sm:leading-[1.02] lg:text-[76px]">
            The notebook that studies with you.
          </h1>

          <p
            className="lp-rise mt-5 max-w-[560px] text-pretty text-base text-muted-foreground sm:text-lg"
            style={delay(60)}
          >
            NotePal is an AI study notebook. Write or import your notes, ask
            questions across all of them, and turn any note into flashcards and
            quizzes you can practise.
          </p>

          <AccountActions
            className="lp-rise mt-8"
            style={delay(120)}
          />

          {/* About the demo button, so hidden (its space kept) without it. */}
          <p
            className="lp-rise lp-demo-note mt-4 text-sm text-muted-foreground"
            style={delay(120)}
          >
            No sign-up needed. The demo opens a temporary account with sample
            notes.
          </p>
        </div>

        <div className="relative mt-12 sm:mt-16">
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 top-28 bg-gradient-to-b from-transparent via-brand/[0.07] to-brand/[0.16] dark:via-brand/[0.05] dark:to-brand/[0.12]"
          >
            <div className="lp-vlines absolute inset-0" />
          </div>
          <div
            className="lp-rise relative px-4 pb-10 sm:px-10 sm:pb-16"
            style={delay(180)}
          >
            <HeroApp />
          </div>
        </div>
      </Frame>
    </section>
  );
};
