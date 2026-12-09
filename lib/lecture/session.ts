import { toast } from "sonner";

import {
  useLecture,
  type LecturePartStatus,
  type LecturePhase,
} from "@/hooks/use-lecture";
import { splitAudioFile, transcribePart } from "./audio-file";
import { audioExtension, audioFileProblem, MAX_LECTURE_MINUTES } from "./limits";
import { LectureRecorder, watchLevel } from "./recorder";

// The lecture being recorded or transcribed. It is kept here, outside React,
// so it carries on when the dialog is closed and the user moves around the
// app. What the UI shows (phase, clock, progress) is mirrored into the
// useLecture store; the dialog and the bar at the top both read it there.

/** Parts transcribed at the same time (an uploaded file has many at once). */
const MAX_PARALLEL = 3;

/** One lecture's audio and its transcription. */
interface Run {
  /** Cancels everything in flight when the lecture is discarded. */
  abort: AbortController;
  /** Where the note goes, fixed when the recording or upload starts. */
  folderId: string | null;
  blobs: Blob[];
  /**
   * Each part's job resolves with its text, or null if it failed, so the
   * steps below can wait on them in order.
   */
  jobs: Promise<string | null>[];
  running: number;
  queue: (() => void)[];
  lastError: string;
  recorder?: LectureRecorder;
  stream?: MediaStream;
  stopMeter?: () => void;
  stopping?: boolean;
}

let run: Run | null = null;

const set = useLecture.setState;
const setPhase = (phase: LecturePhase) => set({ phase });

const newRun = (folderId: string | null): Run => {
  run = {
    abort: new AbortController(),
    folderId,
    blobs: [],
    jobs: [],
    running: 0,
    queue: [],
    lastError: "",
  };
  set({ seconds: 0, parts: [], writing: false, error: null });
  return run;
};

// --- Microphone level -------------------------------------------------------

const levelListeners = new Set<(level: number) => void>();

/** Calls `listener` with the microphone's loudness (0 to 1) on every frame. */
export const onLectureLevel = (listener: (level: number) => void) => {
  levelListeners.add(listener);
  return () => {
    levelListeners.delete(listener);
  };
};

const releaseMicrophone = (r: Run) => {
  r.stopMeter?.();
  r.stopMeter = undefined;
  r.stream?.getTracks().forEach((track) => track.stop());
  r.stream = undefined;
};

// --- The finished note ------------------------------------------------------

type CreatedNote = { id: string; title: string; remarks?: string };
let onCreated: ((note: CreatedNote) => void) | null = null;

/** Sets what happens when a note has been created (opening it needs the router). */
export const setLectureNoteHandler = (handler: typeof onCreated) => {
  onCreated = handler;
};

// --- Transcribing -----------------------------------------------------------

const setPart = (index: number, status: LecturePartStatus) =>
  set((state) => ({
    parts: state.parts.map((old, i) => (i === index ? status : old)),
  }));

/** Transcribes part `index`, a few at a time. */
const runPart = async (r: Run, index: number): Promise<string | null> => {
  if (r.running >= MAX_PARALLEL) {
    await new Promise<void>((resolve) => r.queue.push(resolve));
  }
  r.running++;
  const { signal } = r.abort;
  try {
    if (signal.aborted) return null;
    setPart(index, "uploading");
    const blob = r.blobs[index];
    const text = await transcribePart(
      blob,
      `part-${index + 1}.${audioExtension(blob.type) ?? "webm"}`,
      signal,
      () => setPart(index, "transcribing")
    );
    setPart(index, "done");
    return text;
  } catch (problem) {
    if (signal.aborted) return null;
    r.lastError = (problem as Error).message;
    setPart(index, "error");
    return null;
  } finally {
    r.running--;
    r.queue.shift()?.();
  }
};

/** Takes a finished part and starts transcribing it straight away. */
const addPart = (r: Run, blob: Blob) => {
  if (r.abort.signal.aborted) return;
  const index = r.blobs.length;
  r.blobs.push(blob);
  set((state) => ({ parts: [...state.parts, "waiting"] }));
  r.jobs.push(runPart(r, index));
};

/** `retryable` is false when sending the same audio again can't help. */
const fail = (message: string, retryable = true) =>
  set({ writing: false, error: message, phase: "failed", retryable });

/** Asks for the note, then hands it over to be opened. */
const writeNote = async (r: Run, texts: string[]) => {
  const transcript = texts.filter(Boolean).join(" ");
  if (!transcript) return fail("No speech was found in the audio.", false);

  set({ writing: true });
  try {
    const response = await fetch("/api/lecture/note", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript, parentFolderId: r.folderId }),
      signal: r.abort.signal,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || "Couldn't create the note.");
    }
    if (r.abort.signal.aborted) return;
    run = null;
    set({ phase: "idle", seconds: 0, parts: [], writing: false, error: null });
    onCreated?.({
      id: result.id,
      title: result.title,
      remarks: (result.notes as string[] | undefined)?.join(" "),
    });
  } catch (problem) {
    if (r.abort.signal.aborted) return;
    fail(
      problem instanceof TypeError
        ? "Couldn't reach the server. Check your connection."
        : (problem as Error).message
    );
  }
};

/** Waits for every part, then writes the note. `partial` skips failed parts. */
const finish = async (r: Run, partial = false) => {
  set({ error: null, phase: "working" });
  const texts = await Promise.all(r.jobs);
  if (r.abort.signal.aborted) return;
  if (texts.length === 0) return fail("Nothing was recorded.", false);
  if (!partial && texts.includes(null)) {
    return fail(r.lastError || "Couldn't transcribe the audio.");
  }
  await writeNote(
    r,
    texts.filter((text) => text !== null)
  );
};

/** Sends the parts that failed again, then carries on. */
const resend = async (r: Run) => {
  const texts = await Promise.all(r.jobs);
  texts.forEach((text, index) => {
    if (text === null) r.jobs[index] = runPart(r, index);
  });
  await finish(r);
};

// --- What the dialog and the bar call ---------------------------------------

/** Opens the microphone and starts recording. The note will go in `folderId`. */
export async function startLectureRecording(folderId: string | null) {
  if (run) return;
  const r = newRun(folderId);

  let microphone: MediaStream;
  try {
    microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (problem) {
    if (run === r) run = null;
    set({
      error:
        (problem as Error).name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it in your browser's site settings, then start again."
          : "No microphone was found.",
    });
    return;
  }
  if (r.abort.signal.aborted) {
    microphone.getTracks().forEach((track) => track.stop());
    return;
  }

  r.stream = microphone;
  r.stopMeter = watchLevel(microphone, (level) =>
    levelListeners.forEach((listener) => listener(level))
  );
  r.recorder = new LectureRecorder(microphone, {
    onPart: (part) => addPart(r, part),
    onTime: (seconds) => {
      if (run === r) set({ seconds });
    },
    onLimit: () => {
      toast.info(`Recording stopped at the ${MAX_LECTURE_MINUTES}-minute limit.`);
      void stopLectureRecording();
    },
  });
  r.recorder.start();
  setPhase("recording");
}

export function pauseLectureRecording() {
  if (useLecture.getState().phase !== "recording") return;
  run?.recorder?.pause();
  setPhase("paused");
}

export function resumeLectureRecording() {
  if (useLecture.getState().phase !== "paused") return;
  run?.recorder?.resume();
  setPhase("recording");
}

/** Stops recording, then transcribes what is left and writes the note. */
export async function stopLectureRecording() {
  const r = run;
  // The limit and a Stop button can both get here.
  if (!r?.recorder || r.stopping) return;
  r.stopping = true;
  setPhase("working");
  await r.recorder.stop();
  releaseMicrophone(r);
  if (r.abort.signal.aborted) return;
  // Parts that failed while recording get a second go.
  await resend(r);
}

/** Transcribes an uploaded audio file. The note will go in `folderId`. */
export async function uploadLecture(file: File, folderId: string | null) {
  if (run) return;
  const problem = audioFileProblem(file.name, file.size);
  if (problem) return set({ error: problem });

  const r = newRun(folderId);
  setPhase("preparing");
  try {
    const pieces = await splitAudioFile(file);
    if (r.abort.signal.aborted) return;
    pieces.forEach((piece) => addPart(r, piece));
  } catch (problem) {
    if (r.abort.signal.aborted) return;
    run = null;
    set({ error: (problem as Error).message, phase: "idle" });
    return;
  }
  await finish(r);
}

/** After a failure: sends what failed again. */
export async function retryLecture() {
  if (run && useLecture.getState().phase === "failed") await resend(run);
}

/** After a failure: writes the note from the parts that were transcribed. */
export async function finishLectureWithPartial() {
  if (run && useLecture.getState().phase === "failed") await finish(run, true);
}

/** Throws the lecture away: stops the microphone and cancels what is in flight. */
export function discardLecture() {
  const r = run;
  run = null;
  if (r) {
    r.abort.abort();
    void r.recorder?.stop();
    releaseMicrophone(r);
  }
  set({ phase: "idle", seconds: 0, parts: [], writing: false, error: null });
}
