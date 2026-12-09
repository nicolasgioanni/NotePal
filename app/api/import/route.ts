import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { startAi } from "@/lib/ai/access";
import { userRef } from "@/lib/firebase-admin";
import { createDocument } from "@/db/firebase/document";
import { convertFile } from "@/lib/import/convert";
import { ImportError } from "@/lib/import/errors";
import {
  importProblem,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_LABEL,
} from "@/lib/import/limits";

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

/**
 * Imports one file (Markdown, text, .docx or PDF) as a new note. The dialog
 * sends files one at a time, so each gets its own progress and error.
 *
 * multipart/form-data: `file`, optional `parentFolderId`, optional
 * `cleanup=1` (tidy PDF text with AI).
 */
export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return fail("Unauthorized", 401);

  const limited = await rateLimit("import", req.headers);
  if (limited) return limited;

  // Refuse oversized uploads before reading them into memory. The header
  // can be missing or wrong, so the real size is checked again below.
  if (Number(req.headers.get("content-length")) > MAX_IMPORT_BYTES + 64 * 1024) {
    return fail(`Too large. The limit is ${MAX_IMPORT_LABEL}.`, 413);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Invalid upload.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("No file was uploaded.", 400);

  const problem = importProblem(file.name, file.size);
  if (problem) {
    return fail(problem, file.size > MAX_IMPORT_BYTES ? 413 : 415);
  }

  try {
    const wantsCleanup = form.get("cleanup") === "1";
    const note = await convertFile(
      file.name,
      new Uint8Array(await file.arrayBuffer()),
      wantsCleanup
        ? // AI clean-up counts as AI usage. Reaching the limit doesn't fail
          // the import: the extracted text is kept instead.
          async () => {
            if (await rateLimit("importCleanup", req.headers)) {
              return "Too many AI clean-ups today, so the extracted text was kept.";
            }
            const ai = await startAi(userId);
            return ai instanceof Response
              ? "You've reached today's AI usage limit, so the extracted text was kept."
              : ai;
          }
        : undefined
    );

    // Only file the note in a folder that is really this user's (and isn't
    // in the trash).
    const folderId = form.get("parentFolderId");
    const folder =
      typeof folderId === "string" && /^[A-Za-z0-9]{1,64}$/.test(folderId)
        ? await userRef(userId).collection("folders").doc(folderId).get()
        : undefined;
    const folderExists = !!folder?.exists && !folder.data()?.deletedAt;

    // The same server action the app uses for new notes: it takes the owner
    // from the session and writes with the Admin SDK.
    const id = await createDocument({
      title: note.title,
      markdown: note.markdown,
      parentFolderId: folderExists ? (folderId as string) : null,
    });

    return Response.json({ id, title: note.title, notes: note.notes });
  } catch (error) {
    if (error instanceof ImportError) return fail(error.message, error.status);
    console.error("Import error:", error);
    return fail("Couldn't import this file.", 500);
  }
}
