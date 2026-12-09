"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Check, FileText, Loader2, WandSparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Status = "working" | "done" | "too_many" | "error";

// What lib/demo.ts creates. The account is made in one request, so these
// tick off on a timer; they all finish as soon as the request does.
const STEPS = [
  "Creating your account",
  "Adding sample notes",
  "Making a flashcard deck",
  "Writing a quiz",
];
const STEP_MS = 650;
// Long enough to see the cards land when the server answers instantly.
const MIN_SHOW_MS = 1400;

/**
 * Where to go once the demo account exists: the page that sent the visitor
 * here as ?next= (the feature requests page does), else the dashboard. Only
 * a path on this site is accepted.
 */
const afterDemo = () => {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : "/dashboard";
};

/**
 * Creates a demo account (see lib/demo.ts), then opens the app. Shown as a
 * full page so "Try the demo" responds the instant it's clicked.
 */
export function DemoSetup() {
  const [status, setStatus] = useState<Status>("working");
  const [step, setStep] = useState(0);
  const started = useRef(false);

  const start = useCallback(async () => {
    setStatus("working");
    setStep(0);
    const shownFrom = Date.now();
    let result: Awaited<ReturnType<typeof signIn>>;
    try {
      result = await signIn("demo", { redirect: false });
    } catch {
      // signIn throws when the response isn't JSON, e.g. a work network's
      // proxy answering with its own HTML block page. Show the error
      // instead of leaving the steps spinning forever.
      setStatus("error");
      return;
    }
    if (result?.error) {
      setStatus(result.code === "too_many_demos" ? "too_many" : "error");
      return;
    }
    const wait = Math.max(0, MIN_SHOW_MS - (Date.now() - shownFrom));
    await new Promise((resolve) => setTimeout(resolve, wait));
    setStatus("done");
    setStep(STEPS.length);
    await new Promise((resolve) => setTimeout(resolve, 450));
    // replace, so Back from the app returns to the page with the demo
    // button instead of to this page, which would make another account.
    // A full page load guarantees the app renders with the new session.
    window.location.replace(afterDemo());
  }, []);

  useEffect(() => {
    // Once, even when React runs effects twice in development.
    if (started.current) return;
    started.current = true;
    void start();
  }, [start]);

  // Tick through the steps while waiting, holding on the last one.
  useEffect(() => {
    if (status !== "working") return;
    const timer = setInterval(
      () => setStep((current) => Math.min(current + 1, STEPS.length - 1)),
      STEP_MS
    );
    return () => clearInterval(timer);
  }, [status]);

  if (status === "too_many" || status === "error") {
    return (
      <Screen>
        <div
          role="alert"
          className="flex flex-col items-center gap-4 text-center"
        >
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">
              {status === "too_many"
                ? "Too many demo accounts"
                : "Couldn't start the demo"}
            </h1>
            <p className="max-w-sm text-sm text-muted-foreground">
              {status === "too_many"
                ? "Too many demo accounts were made from your network. Please try again later."
                : "Something went wrong while creating the demo account."}
            </p>
          </div>
          <div className="flex gap-2">
            {status === "error" && (
              <Button onClick={() => void start()}>Try again</Button>
            )}
            <Button
              variant="outline"
              asChild
            >
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      {/* Steps 1-3 are the note, the deck and the quiz: each card lands
          with its own step. */}
      <CardStack shown={Math.min(step, 3)} />

      <div
        role="status"
        className="flex w-full max-w-[260px] flex-col gap-4"
      >
        <h1 className="text-center text-lg font-semibold">
          {status === "done" ? "Opening NotePal" : "Setting up your demo"}
        </h1>
        <ul className="flex flex-col gap-2 text-sm">
          {STEPS.map((label, index) => {
            const done = index < step;
            const current = index === step && status === "working";
            return (
              <li
                key={label}
                className={cn(
                  "flex items-center gap-2.5 transition-colors duration-300",
                  done || current
                    ? "text-foreground"
                    : "text-muted-foreground/50"
                )}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {done ? (
                    <span className="demo-check flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white">
                      <Check
                        className="h-2.5 w-2.5"
                        strokeWidth={3.5}
                      />
                    </span>
                  ) : current ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
                {label}
              </li>
            );
          })}
        </ul>
      </div>
    </Screen>
  );
}

const Screen = ({ children }: { children: React.ReactNode }) => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-background px-6">
    {children}
  </main>
);

/** A note, a flashcard and a quiz dropping onto a pile, one per step. */
const CardStack = ({ shown }: { shown: number }) => (
  <div
    aria-hidden
    className="demo-stack relative h-[150px] w-[220px]"
  >
    {shown >= 1 && (
      <StackCard
        tilt={-7}
        className="left-0 top-3"
      >
        <CardLabel icon={<FileText className="h-3 w-3" />}>
          Photosynthesis
        </CardLabel>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {[100, 86, 92, 60].map((width, index) => (
            <span
              key={index}
              className="demo-line block h-1.5 rounded-full bg-foreground/10"
              style={{
                width: `${width}%`,
                animationDelay: `${250 + index * 90}ms`,
              }}
            />
          ))}
        </div>
      </StackCard>
    )}
    {shown >= 2 && (
      <StackCard
        tilt={5}
        className="left-6 top-1"
      >
        <CardLabel icon={<Zap className="h-3 w-3" />}>
          Cell Biology Basics
        </CardLabel>
        <p className="mt-3 text-center text-[13px] font-medium">
          What does the mitochondria do?
        </p>
      </StackCard>
    )}
    {shown >= 3 && (
      <StackCard
        tilt={-2}
        className="left-12 top-5"
      >
        <CardLabel icon={<WandSparkles className="h-3 w-3" />}>
          Photosynthesis Check
        </CardLabel>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {["Chloroplast", "Nucleus"].map((option, index) => (
            <span
              key={option}
              className={cn(
                "flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px]",
                index === 0
                  ? "border-brand/40 bg-brand/10 text-foreground"
                  : "border-border text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full border",
                  index === 0
                    ? "border-brand bg-brand"
                    : "border-muted-foreground/40"
                )}
              />
              {option}
            </span>
          ))}
        </div>
      </StackCard>
    )}
  </div>
);

const StackCard = ({
  tilt,
  className,
  children,
}: {
  tilt: number;
  className: string;
  children: React.ReactNode;
}) => (
  <div
    className={cn(
      "demo-card absolute w-[170px] rounded-xl border border-border bg-background p-3 shadow-card",
      className
    )}
    style={
      {
        "--demo-tilt": `${tilt}deg`,
        "--demo-tilt-from": `${tilt * 2.5}deg`,
      } as React.CSSProperties
    }
  >
    {children}
  </div>
);

const CardLabel = ({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
    {icon}
    {children}
  </span>
);
