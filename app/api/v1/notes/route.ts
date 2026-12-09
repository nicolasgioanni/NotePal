import { apiRoute, paginate } from "@/lib/api/http";
import { listQuery, noteCreate } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import { createNote, folderOrNull, getNote, listNotes } from "@/lib/workspace";

/** The notes that aren't in the trash, newest first. */
export const GET = apiRoute({ query: listQuery }, async ({ userId, query }) => {
  const notes = await listNotes(userId);
  return paginate(notes.map(serialize.noteSummary), query);
});

export const POST = apiRoute(
  { body: noteCreate, status: 201 },
  async ({ userId, body }) => {
    const id = await createNote(userId, {
      title: body.title,
      markdown: body.markdown,
      parentFolderId: await folderOrNull(userId, body.folder_id),
    });
    return serialize.note((await getNote(userId, id))!);
  }
);
