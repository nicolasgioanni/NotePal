import localFont from "next/font/local";

// Self-hosted Inter (variable, latin, SIL OFL). Next 14.1's Google Fonts
// loader can't parse Google's current responses and fails the build.
export const inter = localFont({
  src: "../app/fonts/inter-latin-variable.woff2",
  weight: "100 900",
  display: "swap",
});
