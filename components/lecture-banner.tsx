"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLecture } from "@/hooks/use-lecture";
import { formatClock, MAX_LECTURE_SECONDS } from "@/lib/lecture/limits";
import {
  discardLecture,
  onLectureLevel,
  pauseLectureRecording,
  resumeLectureRecording,
  retryLecture,
  setLectureNoteHandler,
  stopLectureRecording,
} from "@/lib/lecture/session";
import { cn } from "@/lib/utils";

/** The microphone's level as a bar. Written to directly, on every frame. */
export const LevelMeter = ({
  className,
  barClassName,
}: {
  className?: string;
  barClassName?: string;
}) => {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      onLectureLevel((level) => {
        if (bar.current) {
          bar.current.style.transform = `scaleX(${level.toFixed(3)})`;
        }
      }),
    []
  );
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full", className)}
      aria-hidden
    >
      <div
        ref={bar}
        className={cn("h-full origin-left scale-x-0 rounded-full", barClassName)}
      />
    </div>
  );
};

const BarButton = ({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    type="button"
    className={cn(
      "flex h-7 min-w-7 shrink-0 items-center justify-center gap-x-1.5 rounded-md px-2 text-xs font-medium outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70",
      className
    )}
    {...props}
  />
);

/**
 * The bar across the top of the app while a lecture is being recorded or
 * transcribed, so it can carry on with the dialog closed. Mounted once in
 * the app layout, where it also opens the note when one has been created.
 */
export const LectureBanner = () => {
  const router = useRouter();
  const phase = useLecture((store) => store.phase);
  const seconds = useLecture((store) => store.seconds);
  const parts = useLecture((store) => store.parts);
  const writing = useLecture((store) => store.writing);
  const error = useLecture((store) => store.error);
  const retryable = useLecture((store) => store.retryable);
  // The X asks what to do with the lecture before the bar goes away.
  const [asking, setAsking] = useState(false);

  // With the dialog open, the new note is where the user is headed. With it
  // closed they are doing something else, so they get a link instead.
  useEffect(() => {
    setLectureNoteHandler((note) => {
      const { isOpen, onClose } = useLecture.getState();
      const open = () => router.push(`/documents/${note.id}`);
      if (isOpen) {
        onClose();
        open();
      }
      toast.success(`Created "${note.title}".`, {
        description: note.remarks,
        action: isOpen ? undefined : { label: "Open", onClick: open },
      });
    });
    return () => setLectureNoteHandler(null);
  }, [router]);

  // Leaving the app (signing out) ends the lecture.
  useEffect(() => discardLecture, []);

  // Reloading or leaving the page would lose the recording.
  useEffect(() => {
    if (phase === "idle") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  if (phase === "idle") return null;

  const recording = phase === "recording" || phase === "paused";
  const transcribed = parts.filter((status) => status === "done").length;

  return (
    <div
      role="region"
      aria-label="Lecture recording"
      className="flex min-h-10 shrink-0 items-center gap-x-3 bg-brand px-3 py-1.5 text-sm text-brand-foreground"
    >
      {recording && (
        <>
          <span
            className={cn(
              "h-2.5 w-2.5 shrink-0 rounded-full bg-red-500",
              phase === "recording"
                ? "animate-pulse motion-reduce:animate-none"
                : "opacity-50"
            )}
          />
          <span className="font-medium">
            {phase === "recording" ? "Recording lecture" : "Recording paused"}
          </span>
          <span
            className="tabular-nums"
            role="timer"
          >
            {formatClock(seconds)}
            <span className="opacity-70 max-sm:hidden">
              {" "}
              / {formatClock(MAX_LECTURE_SECONDS)}
            </span>
          </span>
          <LevelMeter
            className={cn(
              "w-24 bg-white/25 max-md:hidden",
              phase === "paused" && "opacity-40"
            )}
            barClassName="bg-white"
          />
        </>
      )}

      {(phase === "preparing" || phase === "working") && (
        <>
          <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" />
          <span
            className="truncate font-medium"
            aria-live="polite"
          >
            {phase === "preparing"
              ? "Preparing audio"
              : writing
                ? "Writing lecture note"
                : parts.length > 1
                  ? `Transcribing lecture: ${transcribed} of ${parts.length}`
                  : "Transcribing lecture"}
          </span>
        </>
      )}

      {phase === "failed" && (
        <>
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span
            className="truncate font-medium"
            role="alert"
          >
            {error ?? "The lecture note couldn't be created."}
          </span>
        </>
      )}

      <div className="ml-auto flex items-center gap-x-1.5">
        {recording && (
          <>
            <BarButton
              onClick={
                phase === "recording"
                  ? pauseLectureRecording
                  : resumeLectureRecording
              }
              aria-label={phase === "recording" ? "Pause" : "Resume"}
              title={phase === "recording" ? "Pause" : "Resume"}
            >
              {phase === "recording" ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </BarButton>
          </>
        )}
        {phase === "failed" && retryable && (
          <BarButton
            onClick={() => void retryLecture()}
            className="bg-white/15 hover:bg-white/25"
          >
            Try again
          </BarButton>
        )}
        <BarButton
          // Nothing to keep when the audio had no speech: just clear the bar.
          onClick={() =>
            phase === "failed" && !retryable ? discardLecture() : setAsking(true)
          }
          aria-label="Close"
          title="Close"
        >
          <X className="h-3.5 w-3.5" />
        </BarButton>
      </div>

      <AlertDialog
        open={asking}
        onOpenChange={setAsking}
      >
        <AlertDialogContent>
          {/* Closes the question only: the lecture carries on. */}
          <AlertDialogCancel
            aria-label="Close"
            className="absolute right-3 top-3 mt-0 h-7 w-7 border-0 bg-transparent p-0 text-muted-foreground shadow-none hover:bg-foreground/[0.055] hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </AlertDialogCancel>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {recording ? "End the recording?" : "Discard this lecture?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {recording
                ? "Create a note from what has been recorded so far, or discard the recording. Closing this keeps recording."
                : phase === "failed"
                  ? "The audio is still held, so you can try again. Discarding it can't be undone."
                  : "The note is still being made. Discarding the lecture can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex items-center justify-between gap-x-2">
            <AlertDialogAction
              onClick={discardLecture}
              className="-ml-3 bg-transparent text-muted-foreground shadow-none hover:bg-foreground/[0.055] hover:text-foreground"
            >
              Discard
            </AlertDialogAction>
            {recording && (
              <AlertDialogAction onClick={() => void stopLectureRecording()}>
                Create note
              </AlertDialogAction>
            )}
            {phase === "failed" && (
              <AlertDialogAction onClick={() => void retryLecture()}>
                Try again
              </AlertDialogAction>
            )}
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
