import { create } from "zustand";

/**
 * idle: nothing in progress; the dialog offers recording and uploading.
 * recording / paused: the microphone is open.
 * preparing: an uploaded file is being split.
 * working: waiting for the transcription and the note.
 * failed: something went wrong; the audio is still held, to try again.
 */
export type LecturePhase =
  | "idle"
  | "recording"
  | "paused"
  | "preparing"
  | "working"
  | "failed";

export type LecturePartStatus =
  | "waiting"
  | "uploading"
  | "transcribing"
  | "done"
  | "error";

type LectureState = {
  isOpen: boolean;
  /** Folder to put the note in when opened from a folder's menu. */
  folderId: string | null;
  onOpen: (folderId?: string | null) => void;
  /** Hides the dialog. A lecture in progress carries on (see the bar). */
  onClose: () => void;

  // The lecture in progress. It lives here, not in the dialog, so it keeps
  // going while the dialog is closed. Written by lib/lecture/session.ts.
  phase: LecturePhase;
  /** Seconds recorded so far. */
  seconds: number;
  /** The audio's parts, each transcribed on its own. */
  parts: LecturePartStatus[];
  /** The transcript is done and the note is being written. */
  writing: boolean;
  error: string | null;
  /** After a failure: sending the audio again could still work. */
  retryable: boolean;
};

/** The "Record lecture" dialog and the lecture it is working on. */
export const useLecture = create<LectureState>((set, get) => ({
  isOpen: false,
  folderId: null,
  onOpen: (folderId) => {
    // A recording is run from the bar at the top; there is nothing to show.
    if (get().phase === "recording" || get().phase === "paused") return;
    set({
      isOpen: true,
      folderId: folderId ?? null,
      // An old "microphone blocked" message shouldn't greet a new visit.
      error: get().phase === "idle" ? null : get().error,
    });
  },
  onClose: () => set({ isOpen: false }),

  phase: "idle",
  seconds: 0,
  parts: [],
  writing: false,
  error: null,
  retryable: true,
}));
