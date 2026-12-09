"use client";

// util imports
import { useLayoutEffect } from "react";
import { SIGNED_IN_COOKIE } from "@/lib/signed-in-cookie";

const hasCookie = `document.cookie.split("; ").includes("${SIGNED_IN_COOKIE}=1")`;

/**
 * Sets <html data-signed-in> when the signed-in cookie is there (proxy.ts
 * keeps it in step with the session). landing.css uses the attribute to
 * show "Open NotePal" in place of "Sign in" and "Try the demo"; both are in
 * the static page.
 *
 * The inline script runs while the page is parsed, so the right buttons are
 * there on the first paint. Scripts don't run when the page is reached by a
 * link inside the app, so the effect does the same there, and again when
 * the tab is shown (signing in or out in another tab, or Back to this page).
 */
export function SignedInHint() {
  useLayoutEffect(() => {
    const apply = () =>
      document.documentElement.toggleAttribute(
        "data-signed-in",
        document.cookie.split("; ").includes(`${SIGNED_IN_COOKIE}=1`)
      );
    apply();
    window.addEventListener("pageshow", apply);
    document.addEventListener("visibilitychange", apply);
    return () => {
      window.removeEventListener("pageshow", apply);
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  return (
    <script
      // text/plain in the browser: React warns about scripts it renders
      // there, and they would not run anyway.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{
        __html: `document.documentElement.toggleAttribute("data-signed-in",${hasCookie})`,
      }}
    />
  );
}
