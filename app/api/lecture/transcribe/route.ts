import { APIError, toFile } from "openai";

import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { getOpenAI, OPENAI_TRANSCRIBE_MODEL } from "@/lib/openai";
import { addUsage, getUsage, usageLimitResponse } from "@/lib/usage";
import { LECTURE_AUDIO_USAGE } from "@/lib/usage-config";
import { audioExtension, MAX_PART_BYTES } from "@/lib/lecture/limits";

export const maxDuration = 60;

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

/**
 * Transcribes one part of a lecture and returns its text.
 *
 * Vercel rejects request bodies over 4.5 MB, so the browser never sends a
 * whole lecture: a recording is cut into self-contained parts as it is made,
 * and an uploaded file is split before sending (see components/lecture).
 * Each part comes here on its own and the browser joins the text in order.
 * Nothing is stored: the audio goes to OpenAI and is dropped.
 *
 * multipart/form-data: `file`.
 */
export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return fail("Unauthorized", 401);

  const limited = await rateLimit("lectureAudio", req.headers);
  if (limited) return limited;

  // Refuse oversized uploads before reading them into memory. The header
  // can be missing or wrong, so the real size is checked again below.
  if (Number(req.headers.get("content-length")) > MAX_PART_BYTES + 64 * 1024) {
    return fail("This part of the audio is too large.", 413);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Invalid upload.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("No audio was uploaded.", 400);
  if (file.size === 0) return fail("This audio is empty.", 400);
  if (file.size > MAX_PART_BYTES) {
    return fail("This part of the audio is too large.", 413);
  }

  const extension = audioExtension(file.type);
  if (!extension) return fail("Unsupported audio format.", 415);

  // Speech to text always runs on the app's own OpenAI key, so it counts
  // as usage whichever model the user has chosen for the rest: a fixed
  // amount for each part.
  const usage = await getUsage(userId);
  if (usage.used >= usage.daily) return usageLimitResponse();
  await addUsage(userId, LECTURE_AUDIO_USAGE);

  try {
    const transcription = await getOpenAI().audio.transcriptions.create({
      // The API identifies the format by the file name, so it is set here
      // from the checked type instead of trusting the uploaded name.
      file: await toFile(file, `lecture.${extension}`, { type: file.type }),
      model: OPENAI_TRANSCRIBE_MODEL,
    });
    return Response.json({ text: transcription.text.trim() });
  } catch (error) {
    console.error("Transcription error:", error);
    await addUsage(userId, -LECTURE_AUDIO_USAGE).catch(() => {});
    if (error instanceof APIError && error.status === 400) {
      return fail("Couldn't read this audio. Try a different recording.", 422);
    }
    return fail("Couldn't transcribe the audio.", 500);
  }
}
