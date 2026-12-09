import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { getDocumentById } from "@/db/firebase/document";
import { noteToDocx } from "@/lib/export/docx";
import { exportFileName } from "@/lib/export/file";
import { Document } from "@/models/types";

/**
 * GET /api/export/docx?id=<noteId>: the note as a Word document.
 *
 * Generated on the server so the `docx` library never ships to the browser.
 * The note is read with getDocumentById, which only looks under the
 * signed-in user's own documents.
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = await rateLimit("export", req.headers);
  if (limited) return limited;

  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[A-Za-z0-9]{1,64}$/.test(id)) {
    return Response.json({ error: "Invalid note." }, { status: 400 });
  }

  let note: Document;
  try {
    note = JSON.parse(await getDocumentById(id));
  } catch {
    return Response.json({ error: "Note not found." }, { status: 404 });
  }

  try {
    const file = await noteToDocx(note.title || "Untitled", note.markdown ?? "");
    const name = exportFileName(note.title, "docx");
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        // ASCII fallback plus the real (possibly non-ASCII) name.
        "Content-Disposition": `attachment; filename="${name.replace(/[^\x20-\x7e]|"/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Word export error:", error);
    return Response.json(
      { error: "Couldn't create the Word document." },
      { status: 500 }
    );
  }
}
