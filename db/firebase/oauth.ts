"use server";

import { headers } from "next/headers";
import { requireUserId } from "@/lib/auth";
import { parseAuthorizeRequest, redirectWith } from "@/lib/oauth/authorize";
import {
  createAuthorizationCode,
  listGrants,
  revokeGrant,
} from "@/lib/oauth/tokens";
import { appOriginOf } from "@/lib/origin";

/**
 * The signed-in user's answer on the consent page. The request is checked
 * again here, from the parameters the page was opened with, so the page
 * can't be made to approve something other than what it showed. Returns
 * the address to send the browser to: back to the app, with a one-time
 * code if the user allowed it.
 */
export const answerAuthorization = async (
  params: Record<string, string>,
  allow: boolean
): Promise<{ redirect: string } | { error: string }> => {
  const userId = await requireUserId();
  const app = appOriginOf(await headers());

  const parsed = await parseAuthorizeRequest(params, app);
  if (!parsed.ok) {
    return "redirect" in parsed
      ? { redirect: parsed.redirect }
      : { error: parsed.message };
  }
  const { request } = parsed;

  if (allow !== true) {
    return {
      redirect: redirectWith(request.redirectUri, app, {
        error: "access_denied",
        error_description: "The user denied the request.",
        state: request.state,
      }),
    };
  }
  const code = await createAuthorizationCode(userId, request);
  return {
    redirect: redirectWith(request.redirectUri, app, {
      code,
      state: request.state,
    }),
  };
};

/** The apps the signed-in user has connected (Settings > Connected apps). */
export const listConnectedApps = async () => listGrants(await requireUserId());

/** Disconnects an app. Its tokens stop working at once. */
export const disconnectApp = async (grantId: string) => {
  const userId = await requireUserId();
  if (typeof grantId !== "string" || !/^[A-Za-z0-9]{1,40}$/.test(grantId)) {
    throw new Error("Invalid app.");
  }
  await revokeGrant(userId, grantId);
};
