/**
 * A cookie that says "this browser has a session", for pages that can't ask
 * the server: the session cookie is HttpOnly, and the landing page is static.
 * proxy.ts keeps it in step with the session (signing out also clears it,
 * see lib/sign-out.ts), and the landing page reads it before it first
 * paints to choose between "Sign in" and "Open NotePal" (see SignedInHint).
 * It grants nothing: every route still checks the session itself.
 */
export const SIGNED_IN_COOKIE = "notepal-signed-in";

/** About as long as a session lasts. proxy.ts sets it again when it's gone. */
export const SIGNED_IN_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
