"use client";

import { doc, onSnapshot } from "firebase/firestore";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { create } from "zustand";
import { db } from "@/db/firebase/config";
import { updateGettingStarted } from "@/db/firebase/user";
import {
  resolveGettingStarted,
  type GettingStartedChange,
  type GettingStartedItemId,
  type GettingStartedState,
} from "@/lib/getting-started";
import { useLiveQuery } from "@/lib/live-query";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUser } from "./use-current-user";
import { useFirebaseReady } from "./use-firebase-ready";
import {
  useAllDocuments,
  useAllFlashcardDecks,
  useAllQuizzes,
} from "./use-live-data";
import { useCreateDocument } from "./use-mutations";

// The "Getting started" checklist's client state. Progress is read live from
// users/{uid} and changed through a server action; this store holds what is
// only on screen: actions waiting to be ticked off, and the pointer that
// "Show me" puts on a control.

/** A pointer at a control on the page, with a line saying what to do. */
export type Coach = {
  /** The checklist item this is for ("Show me"); tour steps have none. */
  item?: GettingStartedItemId;
  /** Tour steps: a heading, and where the step is in the tour. */
  title?: string;
  tour?: { index: number; total: number };
  /** CSS selector of the control; the first visible match is used. */
  target: string;
  hint: string;
  /** Said in a toast when the control isn't on screen. */
  fallback: string;
  /** The control is in the sidebar, so the phone's menu has to stay open. */
  inSidebar?: boolean;
};

export const useGettingStartedStore = create<{
  /** Things the user has just done that haven't been saved yet. */
  reported: GettingStartedItemId[];
  coach: Coach | null;
  /** Everything was just finished: the card says so before it goes away. */
  celebrating: boolean;
  /** The step of the tour that is showing, or null when it isn't running. */
  tour: number | null;
}>(() => ({ reported: [], coach: null, celebrating: false, tour: null }));

/**
 * Call when the user actually does a checklist item (sends a message, opens
 * the slash menu, finishes a quiz...). Works anywhere, including outside
 * React; the layout's <GettingStarted /> saves it if the user has the list.
 */
export const reportGettingStarted = (item: GettingStartedItemId) =>
  useGettingStartedStore.setState((state) => ({
    reported: state.reported.includes(item)
      ? state.reported
      : [...state.reported, item],
    // They found it, so the pointer has done its job.
    coach: state.coach?.item && state.coach.item === item ? null : state.coach,
  }));

export const dismissCoach = () =>
  useGettingStartedStore.setState({ coach: null });

// The tour: a short walk through the app, one control at a time, with
// Next / Back / Skip. It is started from the checklist ("Take the tour").

type TourStep = Pick<Coach, "target" | "hint" | "inSidebar"> & {
  title: string;
  /** The page the step's control is on, opened when the step begins. */
  page?: "home" | "note";
};

export const TOUR_STEPS: TourStep[] = [
  {
    title: "Ask NotePal",
    page: "home",
    target: '[data-gs="home-composer"]',
    hint: "Type a question here. The AI searches all your notes and answers in a chat.",
  },
  {
    title: "Search",
    target: '[data-gs="search"]',
    hint: "Finds notes, flashcards, quizzes and chats. ⌘K or Ctrl+K opens it from anywhere.",
    inSidebar: true,
  },
  {
    title: "New",
    target: '[data-gs="new-page"]',
    hint: "Opens a menu for making a blank note, a folder, flashcards or a quiz, importing files, or recording a lecture.",
    inSidebar: true,
  },
  {
    title: "Your pages",
    target: '[data-gs="tree"]',
    hint: "Notes, folders, decks and quizzes. Drag a row to reorder or move it. The ··· on a row renames, moves or trashes it.",
    inSidebar: true,
  },
  {
    title: "Writing in a note",
    page: "note",
    target: '[data-gs="editor"] .ProseMirror > :first-child',
    hint: "Type / for headings, lists and other blocks, and @ to link another note. Select text and Ask AI can rewrite it.",
  },
  {
    title: "Share",
    page: "note",
    target: '[data-gs="share"]',
    hint: "Publish gives this note a public, view-only link. Export is in the ··· menu next to it.",
  },
  {
    title: "Getting started",
    target: '[data-gs="checklist"]',
    hint: "This list has things to try. Show me points at each one, and items tick off as you do them.",
    inSidebar: true,
  },
];

export const startTour = () => useGettingStartedStore.setState({ tour: 0 });

export const endTour = () =>
  useGettingStartedStore.setState({ tour: null, coach: null });

/** Next (1) or Back (-1); going past the last step ends the tour. */
export const stepTour = (by: 1 | -1) =>
  useGettingStartedStore.setState(({ tour }) => {
    if (tour === null) return {};
    const next = Math.max(0, tour + by);
    return next >= TOUR_STEPS.length
      ? { tour: null, coach: null }
      : { tour: next };
  });

/**
 * The user's checklist progress, live through the query cache: undefined
 * while loading, null when they have none (see resolveGettingStarted).
 */
export const useGettingStarted = () => {
  const userId = useCurrentUser()?.id;
  const ready = useFirebaseReady(userId);
  const queryClient = useQueryClient();
  const key = queryKeys.gettingStarted(userId);

  const state = useLiveQuery<GettingStartedState | null>(
    key,
    (set) =>
      onSnapshot(
        doc(db, "users", userId!),
        (snapshot) =>
          set(resolveGettingStarted(snapshot.data()?.gettingStarted)),
        (error) => {
          console.error("Error listening to the checklist:", error);
          set(null);
        }
      ),
    ready
  );

  // Applied at once, then saved by the server action.
  const mutation = useMutation({
    mutationFn: updateGettingStarted,
    onMutate: ({ item, done, dismissed }: GettingStartedChange) => {
      const before = queryClient.getQueryData<GettingStartedState | null>(key);
      const completed = (before?.completed ?? []).filter((id) => id !== item);
      const next: GettingStartedState = {
        completed: item && done !== false ? [...completed, item] : completed,
        dismissed: dismissed ?? before?.dismissed ?? false,
      };
      queryClient.setQueryData(key, next);
      return before;
    },
    onError: (error, _change, before) => {
      console.error("Couldn't save checklist progress.", error);
      queryClient.setQueryData(key, before);
    },
  });

  return { state, update: mutation.mutate };
};

const newestFirst = <T extends { lastOpenedAt?: number }>(items: T[]) =>
  [...items].sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0));

/** Opens a note to try something in; a new one if there are none. */
export const useOpenNote = () => {
  const router = useRouter();
  const { documents } = useAllDocuments();
  const createDocument = useCreateDocument();

  return () => {
    const here = window.location.pathname;
    if (documents.some((note) => here === `/documents/${note.id}`)) return;
    const note = newestFirst(documents)[0];
    if (note) router.push(`/documents/${note.id}`);
    else createDocument();
  };
};

/**
 * "Show me" for a checklist item: goes to the page where it's done (the
 * note, deck or quiz opened most recently, unless one is already open) and
 * points at the control to use.
 */
export const useShowMe = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { flashcardDecks } = useAllFlashcardDecks();
  const { quizzes } = useAllQuizzes();
  const openNote = useOpenNote();

  // Pointing at one thing ends a tour that was going on.
  const point = (coach: Coach) =>
    useGettingStartedStore.setState({ coach, tour: null });

  const inNote = (item: GettingStartedItemId, hint: string) => {
    openNote();
    point({
      item,
      // The first block of the note's text.
      target: '[data-gs="editor"] .ProseMirror > :first-child',
      hint,
      fallback: "Open a note to try this.",
    });
  };

  return (item: GettingStartedItemId) => {
    switch (item) {
      case "ask-home":
        if (pathname !== "/dashboard") router.push("/dashboard");
        return point({
          item,
          target: '[data-gs="home-composer"]',
          hint: "Type a question about your notes here and press Enter.",
          fallback: "Go to Home and type a question in the message box.",
        });

      case "slash-menu":
        return inNote(
          item,
          "Click in the note and type / at the start of an empty line. A menu of blocks opens."
        );

      case "ask-ai":
        return inNote(
          item,
          "Select some of this text. Ask AI is the first button in the toolbar that appears."
        );

      case "link-note":
        return inNote(
          item,
          "Click in the note, type @ and pick a note from the list."
        );

      case "study-deck": {
        const deck = newestFirst(flashcardDecks).find(
          (deck) => deck.flashcards?.length
        );
        if (!deck) {
          router.push("/flashcards/create");
          toast("You have no flashcard deck yet. Create one here, then study it.");
          return;
        }
        if (!flashcardDecks.some((d) => pathname === `/flashcards/${d.id}`)) {
          router.push(`/flashcards/${deck.id}`);
        }
        return point({
          item,
          target: '[data-gs="study-start"]',
          hint: "Click Start studying and go through the cards to the end.",
          fallback: "Open a flashcard deck and click Start studying.",
        });
      }

      case "take-quiz": {
        const quiz = newestFirst(quizzes).find((quiz) => quiz.questions?.length);
        if (!quiz) {
          router.push("/quiz/create");
          toast("You have no quiz yet. Create one here, then take it.");
          return;
        }
        if (!quizzes.some((q) => pathname === `/quiz/${q.id}`)) {
          router.push(`/quiz/${quiz.id}`);
        }
        return point({
          item,
          target: '[data-gs="quiz-start"]',
          hint: "Start the quiz and answer every question to get your score.",
          fallback: "Open a quiz and click Start quiz.",
        });
      }

      case "search":
        return point({
          item,
          target: '[data-gs="search"]',
          hint: "Click Search, or press ⌘K (Ctrl+K on Windows) anywhere.",
          fallback: "Press ⌘K (Ctrl+K on Windows) to open search.",
          inSidebar: true,
        });

      case "publish":
        openNote();
        return point({
          item,
          target: '[data-gs="share"]',
          hint: "Click Share, then Publish. The note gets a public, view-only link.",
          fallback: "Open a note and click Share in the top bar.",
        });
    }
  };
};
