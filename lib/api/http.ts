import "server-only";

import { z } from "zod";
import { looksLikeApiKey, verifyApiKey } from "@/lib/api-keys";
import { limitBy } from "@/lib/ratelimit";
import { toQuestion, WorkspaceError } from "@/lib/workspace";

// What every /api/v1 route shares: the API key check, the per-key rate
// limits, request validation with zod, and one shape for errors:
// { "error": { "code": "...", "message": "..." } }.

export type ErrorCode =
  | "unauthorized"
  | "invalid_request"
  | "not_found"
  | "usage_limit_reached"
  | "rate_limited"
  | "internal_error";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public headers: Record<string, string> = {}
  ) {
    super(message);
  }
}

export const notFound = (what: string) =>
  new ApiError(404, "not_found", `No ${what} with that id.`);

/**
 * Quiz questions in their stored shape. Each is checked by the same rules as
 * in the app, which depend on its type (e.g. multiple_choice needs a wrong
 * option); the first one that fails is a 400 naming it.
 */
export const validQuestions = (questions: unknown[]) =>
  questions.map((question, index) => {
    try {
      return toQuestion(question);
    } catch (error) {
      throw new ApiError(
        400,
        "invalid_request",
        `questions.${index}: ${(error as Error).message}`
      );
    }
  });

export const errorResponse = (error: ApiError, headers: HeadersInit = {}) =>
  Response.json(
    { error: { code: error.code, message: error.message } },
    { status: error.status, headers: { ...headers, ...error.headers } }
  );

/** The key from "Authorization: Bearer <key>", or null. */
export const bearerToken = (req: Request) => {
  const match = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
};

/**
 * Counts the request against the key's limits (60 a minute, 2,000 a day).
 * Returns the X-RateLimit-* headers, and throws a 429 when over a limit.
 * The headers describe the limit that is closest to running out.
 */
const rateLimitKey = async (keyId: string) => {
  const [minute, day] = await Promise.all([
    limitBy("apiMinute", keyId),
    limitBy("apiDay", keyId),
  ]);
  const results = [minute, day].filter((result) => result !== null);
  if (results.length === 0) return {};

  const blocked = results.find((result) => !result.success);
  const shown =
    blocked ?? results.reduce((a, b) => (a.remaining <= b.remaining ? a : b));
  const headers = {
    "X-RateLimit-Limit": String(shown.limit),
    "X-RateLimit-Remaining": String(Math.max(0, shown.remaining)),
    // Seconds since the epoch at which the window resets.
    "X-RateLimit-Reset": String(Math.ceil(shown.reset / 1000)),
  };
  if (blocked) {
    throw new ApiError(
      429,
      "rate_limited",
      `Rate limit reached: ${blocked.limit} requests per ${blocked === minute ? "minute" : "day"} for each API key.`,
      {
        ...headers,
        "Retry-After": String(
          Math.max(1, Math.ceil((blocked.reset - Date.now()) / 1000))
        ),
      }
    );
  }
  return headers;
};

const describe = (error: z.ZodError) => {
  const issue = error.issues[0];
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
};

type Context<Q, B> = {
  /** The owner of the API key. Every read and write is scoped to them. */
  userId: string;
  query: Q;
  body: B;
  /** Dynamic route segments, e.g. { id }. */
  params: Record<string, string>;
  req: Request;
};

/**
 * Wraps a /api/v1 handler. The handler gets the key's owner and the parsed
 * query and body, and returns the JSON to send (or a Response of its own),
 * or throws an ApiError.
 */
export function apiRoute<Q = unknown, B = unknown>(
  schemas: { query?: z.ZodType<Q>; body?: z.ZodType<B>; status?: number },
  handler: (context: Context<Q, B>) => Promise<unknown>
) {
  return async (
    req: Request,
    route: { params: Promise<Record<string, string>> }
  ): Promise<Response> => {
    let headers: Record<string, string> = { "Cache-Control": "no-store" };
    try {
      const token = bearerToken(req);
      if (!token) {
        throw new ApiError(
          401,
          "unauthorized",
          "Send your API key in the Authorization header: Bearer np_live_..."
        );
      }
      const key = looksLikeApiKey(token) ? await verifyApiKey(token) : null;
      if (!key) {
        throw new ApiError(401, "unauthorized", "This API key isn't valid. It may have been revoked.");
      }
      headers = { ...headers, ...(await rateLimitKey(key.keyId)) };

      const url = new URL(req.url);
      const query = schemas.query?.safeParse(
        Object.fromEntries(url.searchParams)
      );
      if (query && !query.success) {
        throw new ApiError(400, "invalid_request", describe(query.error));
      }

      let body: z.ZodSafeParseResult<B> | undefined;
      if (schemas.body) {
        const json = await req.json().catch(() => undefined);
        if (json === undefined) {
          throw new ApiError(400, "invalid_request", "The request body must be JSON.");
        }
        body = schemas.body.safeParse(json);
        if (!body.success) {
          throw new ApiError(400, "invalid_request", describe(body.error));
        }
      }

      const result = await handler({
        userId: key.userId,
        query: query?.data as Q,
        body: body?.data as B,
        params: await route.params,
        req,
      });
      if (result instanceof Response) {
        for (const [name, value] of Object.entries(headers)) {
          result.headers.set(name, value);
        }
        return result;
      }
      return Response.json(result, { status: schemas.status ?? 200, headers });
    } catch (error) {
      if (error instanceof ApiError) return errorResponse(error, headers);
      // E.g. moving something into a folder that doesn't exist.
      if (error instanceof WorkspaceError) {
        return errorResponse(
          new ApiError(400, "invalid_request", error.message),
          headers
        );
      }
      console.error("API error:", error);
      return errorResponse(
        new ApiError(500, "internal_error", "Something went wrong."),
        headers
      );
    }
  };
}

/** One page of a list, and the cursor for the next (the last item's id). */
export const paginate = <T extends { id: string }>(
  items: T[],
  { limit, cursor }: { limit: number; cursor?: string }
) => {
  let start = 0;
  if (cursor) {
    const index = items.findIndex((item) => item.id === cursor);
    if (index === -1) {
      throw new ApiError(400, "invalid_request", "cursor: not a cursor from this list.");
    }
    start = index + 1;
  }
  const page = items.slice(start, start + limit);
  const hasMore = start + limit < items.length;
  return {
    data: page,
    has_more: hasMore,
    next_cursor: hasMore ? page[page.length - 1].id : null,
  };
};
