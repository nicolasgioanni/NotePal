"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  TOUR_STEPS,
  useGettingStarted,
  useGettingStartedStore,
  useOpenNote,
} from "@/hooks/use-getting-started";
import { GETTING_STARTED_ITEMS } from "@/lib/getting-started";
import { CoachMark } from "./coach-mark";

/** How long the card says "all done" before it goes away. */
const CELEBRATION_MS = 6000;

/**
 * The checklist's behaviour, mounted once in the app layout: ticks items off
 * as the user does them, puts the list away when it's finished, and draws
 * the "Show me" pointer. The list itself is the card in the sidebar.
 */
export const GettingStarted = () => {
  const { state, update } = useGettingStarted();
  const reported = useGettingStartedStore((store) => store.reported);

  // Save what the user has just done. Users without the checklist (accounts
  // older than it, who never turned it on) get nothing written.
  useEffect(() => {
    if (state === undefined || reported.length === 0) return;
    useGettingStartedStore.setState({ reported: [] });
    if (!state) return;
    reported
      .filter((item) => !state.completed.includes(item))
      .forEach((item) => update({ item, done: true }));
  }, [reported, state, update]);

  // The last item was just ticked: say so for a moment, then put the list
  // away. Only on the change, so a finished list that's reopened later stays.
  const allDone = state?.completed.length === GETTING_STARTED_ITEMS.length;
  const wasDone = useRef<boolean | undefined>(undefined);
  const hidden = state?.dismissed;
  useEffect(() => {
    if (!state) return;
    const before = wasDone.current;
    wasDone.current = allDone;
    if (before !== false || !allDone || hidden) return;

    useGettingStartedStore.setState({ celebrating: true });
    const timer = setTimeout(() => {
      useGettingStartedStore.setState({ celebrating: false });
      update({ dismissed: true });
    }, CELEBRATION_MS);
    return () => {
      clearTimeout(timer);
      useGettingStartedStore.setState({ celebrating: false });
    };
    // `state` only matters for having loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone, state === undefined || state === null]);

  // The tour (started from the card). Each step: open the page its control
  // is on, then point at the control.
  const tour = useGettingStartedStore((store) => store.tour);
  const router = useRouter();
  const openNote = useOpenNote();
  useEffect(() => {
    if (tour === null) return;
    const { page, ...step } = TOUR_STEPS[tour];
    if (page === "home" && window.location.pathname !== "/dashboard") {
      router.push("/dashboard");
    }
    if (page === "note") openNote();
    useGettingStartedStore.setState({
      coach: {
        ...step,
        fallback: "",
        tour: { index: tour, total: TOUR_STEPS.length },
      },
    });
    // Only the step changing should run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour]);

  return <CoachMark />;
};
