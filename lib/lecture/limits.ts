// Shared by the lecture dialog (recording, splitting and checking audio in
// the browser) and the /api/lecture routes (which enforce the same rules).

/**
 * Longest lecture that can be turned into a note. Half an hour is about
 * 4,500 spoken words: one model call can restructure that within the
 * route's time limit, and it keeps a demo visit cheap.
 */
export const MAX_LECTURE_MINUTES = 30;
export const MAX_LECTURE_SECONDS = MAX_LECTURE_MINUTES * 60;

/**
 * Largest piece of audio in one request. Vercel rejects request bodies over
 * 4.5 MB before they reach the route, so audio is sent in parts that stay
 * under that, and each part is transcribed on its own.
 */
export const MAX_PART_BYTES = 4 * 1024 * 1024;

/** A recording starts a new part after this long… */
export const RECORD_PART_SECONDS = 5 * 60;
/** …or sooner, if the browser records at a higher bitrate than asked. */
export const RECORD_PART_BYTES = 3.5 * 1024 * 1024;
/** Mono Opus at this bitrate is clear speech at about 180 KB a minute. */
export const RECORD_BITS_PER_SECOND = 24_000;

/** Largest audio file that can be uploaded (it is split in the browser). */
export const MAX_AUDIO_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_AUDIO_FILE_LABEL = "50 MB";

/** Container formats the transcription API reads, by file extension. */
const AUDIO_TYPES: Record<string, string> = {
  webm: "audio/webm",
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
  mp4: "audio/mp4",
  m4a: "audio/mp4",
  wav: "audio/wav",
  flac: "audio/flac",
};

/** For the file picker's `accept` attribute. */
export const AUDIO_ACCEPT = Object.keys(AUDIO_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");

/**
 * The extension to name a piece of audio with, from its MIME type
 * ("audio/webm;codecs=opus" → "webm"), or undefined if it isn't supported.
 * The transcription API goes by the file name, so this is what it sees.
 */
export const audioExtension = (mimeType: string) => {
  const type = mimeType.split(";")[0].trim().toLowerCase();
  const known: Record<string, string> = {
    "audio/webm": "webm",
    "video/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/mp4": "mp4",
    "video/mp4": "mp4",
    "audio/x-m4a": "m4a",
    "audio/m4a": "m4a",
    "audio/aac": "m4a",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/wave": "wav",
    "audio/flac": "flac",
    "audio/x-flac": "flac",
  };
  return known[type];
};

const fileExtension = (name: string) =>
  name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";

/** Why an audio file can't be uploaded, or null if it can. */
export const audioFileProblem = (name: string, size: number): string | null => {
  if (!AUDIO_TYPES[fileExtension(name)]) {
    return "Unsupported file type. Use MP3, M4A, WAV, WebM, Ogg or FLAC.";
  }
  if (size === 0) return "This file is empty.";
  if (size > MAX_AUDIO_FILE_BYTES) {
    return `Too large (${(size / 1024 / 1024).toFixed(0)} MB). The limit is ${MAX_AUDIO_FILE_LABEL}.`;
  }
  return null;
};

/** The MIME type for an uploaded file, going by its extension. */
export const audioFileType = (name: string) => AUDIO_TYPES[fileExtension(name)];

/**
 * Longest transcript the note route accepts. 30 minutes of fast speech is
 * about 35,000 characters; anything far past that didn't come from here.
 */
export const MAX_TRANSCRIPT_CHARS = 60_000;

/** "4:07" */
export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
