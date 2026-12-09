import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { startAi } from "@/lib/ai/access";
import { userRef } from "@/lib/firebase-admin";
import { languageInstruction } from "@/lib/user-settings";
import { createDocument } from "@/db/firebase/document";
import { MAX_TRANSCRIPT_CHARS } from "@/lib/lecture/limits";
import {
  fallbackTitle,
  lectureMarkdown,
  writeLectureNotes,
} from "@/lib/lecture/note";

export const maxDuration = 60;

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

/**
 * Turns a lecture's transcript into a note: one model call writes the
 * structured notes, the transcript goes underneath, and the note is created
 * through the same server action as any other.
 *
 * JSON: `transcript`, optional `parentFolderId`.
 */
export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return fail("Unauthorized", 401);

  // Every call creates a note, so it counts as an import.
  const limited = await rateLimit("import", req.headers);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const transcript =
    typeof body?.transcript === "string" ? body.transcript.trim() : "";
  if (!transcript) return fail("No speech was found in the audio.", 422);
  if (transcript.length > MAX_TRANSCRIPT_CHARS) {
    return fail("This transcript is too long.", 413);
  }

  try {
    // Writing the notes is the AI step, which counts as AI usage. The limit
    // (or the model failing) doesn't lose the lecture: the transcript is
    // saved as the note instead.
    const notes: string[] = [];
    let written: Awaited<ReturnType<typeof writeLectureNotes>> = null;
    const ai = (await rateLimit("lecture", req.headers))
      ? null
      : await startAi(userId);
    if (!ai) {
      notes.push("Too many lecture notes today, so only the transcript was saved.");
    } else if (ai instanceof Response) {
      notes.push(
        "You've reached today's AI usage limit, so only the transcript was saved."
      );
    } else {
      written = await writeLectureNotes(
        ai,
        transcript,
        await languageInstruction(userId)
      ).catch((error) => {
        console.error("Lecture note error:", error);
        return null;
      });
      if (!written) {
        await ai.refund();
        notes.push("The notes couldn't be written, so only the transcript was saved.");
      }
    }

    // Only file the note in a folder that is really this user's (and isn't
    // in the trash).
    const folderId = body.parentFolderId;
    const folder =
      typeof folderId === "string" && /^[A-Za-z0-9]{1,64}$/.test(folderId)
        ? await userRef(userId).collection("folders").doc(folderId).get()
        : undefined;
    const folderExists = !!folder?.exists && !folder.data()?.deletedAt;

    const title = written?.title || fallbackTitle();
    const id = await createDocument({
      title,
      markdown: lectureMarkdown(written?.markdown ?? "", transcript),
      parentFolderId: folderExists ? (folderId as string) : null,
    });

    return Response.json({ id, title, notes });
  } catch (error) {
    console.error("Lecture note error:", error);
    return fail("Couldn't create the note.", 500);
  }
}
