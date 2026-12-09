"use client";

import { useEffect, useState } from "react";
import { timeAgo } from "@/lib/item-state";

/** A relative time ("5m ago") that keeps itself up to date. */
export const TimeAgo = ({ time }: { time: number }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return <>{timeAgo(time, now)}</>;
};
