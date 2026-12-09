import {
  MAX_LECTURE_SECONDS,
  RECORD_BITS_PER_SECOND,
  RECORD_PART_BYTES,
  RECORD_PART_SECONDS,
} from "./limits";

export const recordingSupported = () =>
  typeof MediaRecorder !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia;

// Opus in WebM (Chrome, Edge, Firefox), else MP4 (Safari).
const mimeType = () =>
  ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find(
    (type) => MediaRecorder.isTypeSupported(type)
  );

interface RecorderEvents {
  /** A finished part of the recording: a complete audio file on its own. */
  onPart: (part: Blob) => void;
  /** Seconds recorded so far, about once a second. Pauses don't count. */
  onTime: (seconds: number) => void;
  /** The length limit was reached; the caller should stop. */
  onLimit: () => void;
}

/**
 * Records a microphone stream as a series of short audio files.
 *
 * One MediaRecorder can't do this: the pieces it hands out while running
 * share a single header, so only the first is playable alone. Instead, every
 * few minutes (or megabytes) a new MediaRecorder is started on the same
 * stream and the old one is stopped, which gives files that can each be
 * uploaded and transcribed separately while the lecture is still going.
 */
export class LectureRecorder {
  private current: MediaRecorder | null = null;
  /** Recorders that haven't delivered their file yet. */
  private open = 0;
  private parts = 0;
  private seconds = 0;
  private mark = 0;
  private finished?: () => void;

  constructor(
    private stream: MediaStream,
    private events: RecorderEvents
  ) {}

  start() {
    this.mark = performance.now();
    this.begin();
  }

  private begin() {
    const recorder = new MediaRecorder(this.stream, {
      mimeType: mimeType(),
      audioBitsPerSecond: RECORD_BITS_PER_SECOND,
    });
    const chunks: Blob[] = [];
    let bytes = 0;
    const startedAt = this.seconds;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
        bytes += event.data.size;
      }
      if (recorder !== this.current || recorder.state !== "recording") return;

      this.tick();
      if (this.seconds >= MAX_LECTURE_SECONDS) {
        this.events.onLimit();
      } else if (
        this.seconds - startedAt >= RECORD_PART_SECONDS ||
        bytes >= RECORD_PART_BYTES
      ) {
        // Start the next part before stopping this one, so nothing said in
        // between is lost.
        this.begin();
        recorder.stop();
      }
    };

    recorder.onstop = () => {
      // A sliver left over when the recording stops just after a new part
      // began is too short to transcribe.
      const sliver = this.parts > 0 && this.seconds - startedAt < 1;
      if (bytes > 0 && !sliver) {
        this.parts++;
        this.events.onPart(new Blob(chunks, { type: recorder.mimeType }));
      }
      this.open--;
      if (this.open === 0) this.finished?.();
    };

    this.open++;
    this.current = recorder;
    // A piece every second, to keep the clock and the size check current.
    recorder.start(1000);
  }

  /** Adds the time since the last tick to the clock. */
  private tick() {
    const now = performance.now();
    this.seconds += (now - this.mark) / 1000;
    this.mark = now;
    this.events.onTime(this.seconds);
  }

  pause() {
    if (this.current?.state !== "recording") return;
    this.tick();
    this.current.pause();
  }

  resume() {
    if (this.current?.state !== "paused") return;
    this.mark = performance.now();
    this.current.resume();
  }

  /** Stops recording. Resolves once the last part has been handed over. */
  stop() {
    return new Promise<void>((resolve) => {
      if (this.open === 0) return resolve();
      this.finished = resolve;
      if (this.current && this.current.state !== "inactive") {
        if (this.current.state === "recording") this.tick();
        this.current.stop();
      }
    });
  }
}

/**
 * Reports the stream's loudness (0 to 1) on every frame, for a level meter.
 * Returns a function that stops it.
 */
export function watchLevel(stream: MediaStream, onLevel: (level: number) => void) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);

  const samples = new Uint8Array(analyser.fftSize);
  let frame = 0;
  const read = () => {
    analyser.getByteTimeDomainData(samples);
    let sum = 0;
    for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
    // Speech sits around 0.05 to 0.2 RMS, so scale it up to fill the meter.
    onLevel(Math.min(1, Math.sqrt(sum / samples.length) * 4));
    frame = requestAnimationFrame(read);
  };
  read();

  return () => {
    cancelAnimationFrame(frame);
    void context.close();
  };
}
