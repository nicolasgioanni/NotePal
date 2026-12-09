// ui imports
import { AccountActions } from "./account-actions";
import { Frame } from "./section";
import { Reveal } from "./reveal";

export const Cta = () => {
  return (
    <section className="border-t">
      <Frame className="relative overflow-hidden">
        <div
          aria-hidden
          className="lp-grid absolute inset-0"
        />
        <Reveal className="relative mx-auto flex max-w-[640px] flex-col items-center px-6 py-20 text-center sm:py-28">
          <h2 className="text-balance text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl">
            Try NotePal.
          </h2>
          <p className="mt-4 max-w-[480px] text-pretty text-base text-muted-foreground">
            The demo opens a private, temporary account with sample notes, a
            flashcard deck, a quiz and the AI chat. Nothing to sign up for, and
            it is deleted after 24 hours.
          </p>
          <AccountActions className="mt-8" />
        </Reveal>
      </Frame>
    </section>
  );
};
