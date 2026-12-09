import { apiRoute, paginate } from "@/lib/api/http";
import { folderCreate, listQuery } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import {
  createFolderFor,
  folderOrNull,
  getFolder,
  listFolders,
} from "@/lib/workspace";

export const GET = apiRoute({ query: listQuery }, async ({ userId, query }) => {
  const folders = await listFolders(userId);
  return paginate(folders.map(serialize.folder), query);
});

export const POST = apiRoute(
  { body: folderCreate, status: 201 },
  async ({ userId, body }) => {
    const id = await createFolderFor(userId, {
      title: body.title,
      parentFolderId: await folderOrNull(userId, body.parent_folder_id),
    });
    return serialize.folder((await getFolder(userId, id))!);
  }
);
