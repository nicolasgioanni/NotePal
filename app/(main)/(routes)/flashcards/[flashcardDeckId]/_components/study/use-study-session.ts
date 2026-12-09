import { useReducer } from "react";
import { Flashcard } from "@/models/types";

export type Mark = "known" | "learning";

interface StudySession {
  /** The cards of this round, in study order. */
  cards: Flashcard[];
  index: number;
  flipped: boolean;
  marks: Record<string, Mark>;
  finished: boolean;
}

type Action =
  | { type: "flip" }
  | { type: "next" }
  | { type: "prev" }
  | { type: "mark"; mark: Mark }
  | { type: "restart"; cards: Flashcard[] };

const startSession = (cards: Flashcard[]): StudySession => ({
  cards,
  index: 0,
  flipped: false,
  marks: {},
  finished: false,
});

const advance = (state: StudySession): StudySession =>
  state.index === state.cards.length - 1
    ? { ...state, flipped: false, finished: true }
    : { ...state, flipped: false, index: state.index + 1 };

function reducer(state: StudySession, action: Action): StudySession {
  switch (action.type) {
    case "restart":
      return startSession(action.cards);
    case "prev":
      // From the summary, "previous" reopens the last card.
      if (state.finished) return { ...state, finished: false };
      if (state.index === 0) return state;
      return { ...state, flipped: false, index: state.index - 1 };
  }

  if (state.finished) return state;

  switch (action.type) {
    case "flip":
      return { ...state, flipped: !state.flipped };
    case "next":
      return advance(state);
    case "mark":
      return advance({
        ...state,
        marks: { ...state.marks, [state.cards[state.index].id]: action.mark },
      });
  }
}

/**
 * One study session, kept in memory only. Cards are marked "known" or
 * "learning"; anything not marked "known" counts as missed, so a follow-up
 * round can repeat just those.
 */
export function useStudySession(initialCards: Flashcard[]) {
  const [state, dispatch] = useReducer(reducer, initialCards, startSession);

  const knownCount = state.cards.filter(
    (card) => state.marks[card.id] === "known"
  ).length;
  const learningCount = state.cards.filter(
    (card) => state.marks[card.id] === "learning"
  ).length;
  const missedCards = state.cards.filter(
    (card) => state.marks[card.id] !== "known"
  );

  return {
    ...state,
    card: state.cards[state.index],
    knownCount,
    learningCount,
    missedCards,
    dispatch,
  };
}

/** Fisher-Yates shuffle that returns a new array. */
export function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
