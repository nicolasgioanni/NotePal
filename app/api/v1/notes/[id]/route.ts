import { apiRoute, notFound } from "@/lib/api/http";
import { noteUpdate } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import { getNote, trashItemFor, updateNote } from "@/lib/workspace";

export const GET = apiRoute({}, async ({ userId, params }) => {
  const note = await getNote(userId, params.id);
  if (!note) throw notFound("note");
  return serialize.note(note);
});

export const PATCH = apiRoute(
  { body: noteUpdate },
  async ({ userId, params, body }) => {
    const updated = await updateNote(userId, params.id, {
      title: body.title,
      markdown: body.markdown,
      parentFolderId: body.folder_id,
      favorite: body.favorite,
      icon: body.icon,
    });
    if (!updated) throw notFound("note");
    return serialize.note((await getNote(userId, params.id))!);
  }
);

/** Moves the note to the trash. It can be restored in the app for 30 days. */
export const DELETE = apiRoute({}, async ({ userId, params }) => {
  if (!(await getNote(userId, params.id))) throw notFound("note");
  await trashItemFor(userId, "documents", params.id);
  return { id: params.id, deleted: true };
});
