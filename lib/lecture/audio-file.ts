import {
  audioFileType,
  formatClock,
  MAX_LECTURE_MINUTES,
  MAX_LECTURE_SECONDS,
  MAX_PART_BYTES,
} from "./limits";

// Speech recognition works at 16 kHz mono, so nothing is lost by sending that.
const SAMPLE_RATE = 16_000;
/** 110 seconds of 16-bit mono at 16 kHz is 3.5 MB, under the request limit. */
const WAV_PART_SECONDS = 110;

/** A WAV file holding 16-bit mono samples. */
function wavBlob(samples: Int16Array) {
  const header = new DataView(new ArrayBuffer(44));
  const text = (offset: number, value: string) =>
    [...value].forEach((char, i) => header.setUint8(offset + i, char.charCodeAt(0)));
  const dataBytes = samples.length * 2;

  text(0, "RIFF");
  header.setUint32(4, 36 + dataBytes, true);
  text(8, "WAVE");
  text(12, "fmt ");
  header.setUint32(16, 16, true); // size of this block
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // channels
  header.setUint32(24, SAMPLE_RATE, true);
  header.setUint32(28, SAMPLE_RATE * 2, true); // bytes per second
  header.setUint16(32, 2, true); // bytes per sample
  header.setUint16(34, 16, true); // bits per sample
  text(36, "data");
  header.setUint32(40, dataBytes, true);

  return new Blob([header, samples.buffer as ArrayBuffer], { type: "audio/wav" });
}

/**
 * Splits an uploaded audio file into parts small enough to send.
 *
 * A file under the request limit goes as it is. A compressed file can't be
 * cut at arbitrary bytes and stay playable, so a larger one is decoded by
 * the browser, mixed down to 16 kHz mono and cut into short WAV files.
 *
 * Throws an Error with a message for the user if the file can't be used.
 */
export async function splitAudioFile(file: File): Promise<Blob[]> {
  if (file.size <= MAX_PART_BYTES) {
    return [new Blob([file], { type: audioFileType(file.name) })];
  }

  let audio: AudioBuffer;
  try {
    // Decoding in a 16 kHz context resamples the audio on the way.
    const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
    audio = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error("This browser couldn't read the file. Try MP3 or WAV.");
  }

  if (audio.duration > MAX_LECTURE_SECONDS) {
    throw new Error(
      `This recording is ${formatClock(audio.duration)} long. The limit is ${MAX_LECTURE_MINUTES} minutes.`
    );
  }

  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) =>
    audio.getChannelData(i)
  );
  const partLength = WAV_PART_SECONDS * SAMPLE_RATE;
  const parts: Blob[] = [];
  for (let start = 0; start < audio.length; start += partLength) {
    const samples = new Int16Array(Math.min(partLength, audio.length - start));
    for (let i = 0; i < samples.length; i++) {
      let sum = 0;
      for (const channel of channels) sum += channel[start + i];
      const value = Math.max(-1, Math.min(1, sum / channels.length));
      samples[i] = value * 0x7fff;
    }
    parts.push(wavBlob(samples));
  }
  return parts;
}

/**
 * Sends one part to be transcribed and resolves with its text. `onUploaded`
 * runs when the audio has been sent and the wait is for the transcription
 * (fetch can't report that, so this uses XMLHttpRequest).
 */
export function transcribePart(
  part: Blob,
  name: string,
  signal: AbortSignal,
  onUploaded: () => void
) {
  return new Promise<string>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/lecture/transcribe");
    request.responseType = "json";
    request.upload.onload = onUploaded;
    request.onload = () => {
      const result = request.response ?? {};
      if (request.status >= 200 && request.status < 300) {
        resolve(typeof result.text === "string" ? result.text : "");
      } else {
        reject(new Error(result.error || "Couldn't transcribe the audio."));
      }
    };
    request.onerror = () =>
      reject(new Error("Couldn't reach the server. Check your connection."));
    request.onabort = () => reject(new Error("Cancelled."));
    signal.addEventListener("abort", () => request.abort());

    const body = new FormData();
    body.append("file", part, name);
    request.send(body);
  });
}
