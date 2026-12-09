import NextAuth, { type NextAuthRequest } from "next-auth";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import authConfig from "./auth.config";
import {
  DEFAULT_LOGIN_REDIRECT,
  apiAuthPrefix,
  authRoutes,
  publicRoutes,
  publicRoutePrefixes,
  onboardingRoutes,
  openRoutePrefixes,
} from "@/routes";
import { subdomainOf } from "@/lib/origin";
import {
  SIGNED_IN_COOKIE,
  SIGNED_IN_COOKIE_MAX_AGE,
} from "@/lib/signed-in-cookie";

// Uses the provider-only config (no Firestore adapter) so the proxy only has
// to decode the session cookie, with no database round trip.
const { auth } = NextAuth(authConfig);

/**
 * The app's own pages and routes: who may see what, by session. Returns a
 * redirect or a 401, or nothing to let the request through.
 */
const guard = (req: NextAuthRequest) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const user = req.auth?.user;

  const isApiAuthRoute = nextUrl.pathname.startsWith(apiAuthPrefix);
  const isPublicRoute = publicRoutes.includes(nextUrl.pathname);
  const isAuthRoute = authRoutes.includes(nextUrl.pathname);
  const isOnboardingRoute = onboardingRoutes.includes(nextUrl.pathname);

  if (isApiAuthRoute) {
    return;
  }

  // Published notes look the same for everyone, so skip the session checks
  // (including the onboarding redirect for signed-in users).
  if (publicRoutePrefixes.some((prefix) => nextUrl.pathname.startsWith(prefix))) {
    return;
  }

  if (isAuthRoute) {
    if (isLoggedIn) {
      // Back to where sign-in was asked for (e.g. an OAuth consent page).
      const next = nextUrl.searchParams.get("next");
      return Response.redirect(
        new URL(
          next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
            ? next
            : DEFAULT_LOGIN_REDIRECT,
          nextUrl
        )
      );
    }
    return;
  }

  if (!isLoggedIn && !isPublicRoute) {
    // API callers use fetch, which would follow a redirect and get the login
    // page's HTML back as if it were the response. Return a 401 instead.
    if (nextUrl.pathname.startsWith("/api/")) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const login = new URL("/login", nextUrl);
    // An app's consent page: come back to it after signing in.
    if (nextUrl.pathname.startsWith("/oauth/")) {
      login.searchParams.set("next", nextUrl.pathname + nextUrl.search);
    }
    return Response.redirect(login);
  }

  if (isLoggedIn) {
    if (!isOnboardingRoute) {
      if (user?.name == null || !user?.name) {
        return Response.redirect(new URL("/onboarding", nextUrl));
      }
      return;
    } else {
      if (user?.name) {
        return Response.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
      }
    }
  }

  return;
};

/**
 * Keeps the signed-in cookie in step with the session, so static pages can
 * tell (see lib/signed-in-cookie.ts). Returns nothing when it already is.
 */
const syncSignedInCookie = (req: NextAuthRequest) => {
  const isLoggedIn = !!req.auth;
  if (isLoggedIn === (req.cookies.get(SIGNED_IN_COOKIE)?.value === "1")) {
    return;
  }
  const response = NextResponse.next();
  if (isLoggedIn) {
    response.cookies.set(SIGNED_IN_COOKIE, "1", {
      path: "/",
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      maxAge: SIGNED_IN_COOKIE_MAX_AGE,
    });
  } else {
    response.cookies.delete(SIGNED_IN_COOKIE);
  }
  return response;
};

const appProxy = auth((req) => guard(req) ?? syncSignedInCookie(req));

const isOpen = (pathname: string) =>
  openRoutePrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

/**
 * Runs before every page and route. Two hosts are rewritten to a part of
 * the app: docs.<domain> shows /docs, and mcp.<domain> is the MCP server.
 * Routes that authenticate each request themselves (the REST API, the MCP
 * server, the OAuth endpoints) and the docs skip the session logic
 * entirely, so they are never redirected to the login page.
 */
export function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;
  const subdomain = subdomainOf(req.headers.get("host"));

  if (subdomain === "docs") {
    // docs.<domain>/authentication → /docs/authentication. Links written
    // as /docs/... work on both hosts.
    if (isOpen(pathname)) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = `/docs${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  if (subdomain === "mcp") {
    // mcp.<domain> and mcp.<domain>/mcp are the MCP endpoint. The OAuth
    // metadata (/.well-known) is served here too; nothing else is.
    if (pathname === "/" || pathname === "/mcp") {
      const url = req.nextUrl.clone();
      url.pathname = "/api/mcp";
      // The route needs to know which of the two addresses was used.
      const headers = new Headers(req.headers);
      headers.set("x-notepal-mcp-path", pathname === "/mcp" ? "/mcp" : "/");
      return NextResponse.rewrite(url, { request: { headers } });
    }
    if (pathname.startsWith("/.well-known/")) return NextResponse.next();
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (isOpen(pathname)) return NextResponse.next();

  return (
    appProxy as unknown as (
      req: NextRequest,
      event: NextFetchEvent
    ) => Promise<Response>
  )(req, event);
}

export const config = {
  matcher: [
    // Everything but files, Next.js's own paths and the guides. The guides
    // (/guides) are static pages with nothing to check, so they skip the
    // proxy and are served straight from the CDN.
    "/((?!.+\\.[\\w]+$|_next|guides(?:/|$)).*)",
    "/",
    "/(api|trpc)(.*)",
    // On docs.<domain> and mcp.<domain> the guides still come here, so that
    // those hosts keep serving only the docs and the MCP server.
    {
      source: "/guides/:path*",
      has: [{ type: "host", value: "(?:docs|mcp)\\..*" }],
    },
  ],
};
