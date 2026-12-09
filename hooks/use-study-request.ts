import { create } from "zustand";

/**
 * Lets the command menu start a study session on the open flashcard deck.
 * Each request bumps the count; the deck page starts studying when it
 * changes (the same pattern as use-composer-focus.ts).
 */
export const useStudyRequests = create<{ requests: number }>(() => ({
  requests: 0,
}));

export const requestStudy = () =>
  useStudyRequests.setState((state) => ({ requests: state.requests + 1 }));
