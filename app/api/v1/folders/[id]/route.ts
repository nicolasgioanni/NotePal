import { apiRoute, notFound } from "@/lib/api/http";
import { folderUpdate } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import { getFolder, trashItemFor, updateItem } from "@/lib/workspace";

export const GET = apiRoute({}, async ({ userId, params }) => {
  const folder = await getFolder(userId, params.id);
  if (!folder) throw notFound("folder");
  return serialize.folder(folder);
});

/** Renames the folder, moves it into another one, or changes its icon. */
export const PATCH = apiRoute(
  { body: folderUpdate },
  async ({ userId, params, body }) => {
    const updated = await updateItem(userId, "folders", params.id, {
      title: body.title,
      parentFolderId: body.parent_folder_id,
      icon: body.icon,
    });
    if (!updated) throw notFound("folder");
    return serialize.folder((await getFolder(userId, params.id))!);
  }
);

/** Moves the folder to the trash, with everything inside it. */
export const DELETE = apiRoute({}, async ({ userId, params }) => {
  if (!(await getFolder(userId, params.id))) throw notFound("folder");
  await trashItemFor(userId, "folders", params.id);
  return { id: params.id, deleted: true };
});
