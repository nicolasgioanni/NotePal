import type { Metadata } from "next";
import { inter } from "@/lib/fonts";
import "./globals.css";
import "./prosemirror.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "NotePal",
  description:
    "Elevate your study and productivity with AI-driven note-taking. Create notes, generate custom quizzes, and get real-time assistance, all in one intuitive platform. Transform your learning experience with NotePal today.",
  // A browser tab shows the mark alone, with no background, in the colour
  // that suits the theme. /favicon.ico and /icon.png (in public/) are the
  // mark on a white square, for anything that draws the icon on a tile of
  // its own, such as the connector list in Claude.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      {
        url: "/logo-light.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/logo-dark.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180" }],
  },
};

// No auth() call here: it would make every page, including the public
// landing and login pages, render dynamically. The session is provided by
// the layouts that need it (see AuthSessionProvider).
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      className="h-full"
      lang="en"
      suppressHydrationWarning
    >
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          storageKey="notepal-theme"
        >
          <TooltipProvider delayDuration={200}>
            <Toaster
              position="bottom-center"
              richColors
            />
            {children}
          </TooltipProvider>
        </ThemeProvider>
        {/* Vercel Web Analytics: page views and visitors, without cookies.
            Sends nothing until it is enabled for the project on Vercel. */}
        <Analytics />
      </body>
    </html>
  );
}
