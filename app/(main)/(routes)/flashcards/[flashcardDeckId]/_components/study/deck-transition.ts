import { flushSync } from "react-dom";

/**
 * Switches between the deck overview and study mode. Where the browser
 * supports the View Transitions API the deck morphs between its two sizes
 * (see study.css); otherwise, or with reduced motion, it's an instant switch.
 */
export function runDeckTransition(
  direction: "enter" | "exit",
  update: () => void
) {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reduceMotion || !("startViewTransition" in document)) {
    update();
    return;
  }

  const root = document.documentElement;
  root.dataset.deckTransition = direction;
  const transition = document.startViewTransition(() => flushSync(update));
  transition.finished.finally(() => {
    delete root.dataset.deckTransition;
  });
}
