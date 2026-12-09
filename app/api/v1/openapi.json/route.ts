import { openApiDocument } from "@/lib/api/openapi";
import { appOrigin } from "@/lib/origin";

/** The API's OpenAPI 3.1 document. Public: it describes, it doesn't expose. */
export function GET(req: Request) {
  return Response.json(openApiDocument(appOrigin(req)), {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}
