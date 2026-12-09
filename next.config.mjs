import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("./package.json", "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Shown in Settings > About.
  env: { NEXT_PUBLIC_APP_VERSION: version },
  images: {
    // 90 is for the screenshots in the guides, which are mostly text.
    qualities: [75, 90],
  },
  experimental: {
    // Keep visited pages in the client router cache for 5 minutes, so going
    // back to one doesn't wait on the server. Safe here because the app's
    // pages hold no server-rendered data: notes come from Firestore
    // listeners in the browser, which stay live either way.
    staleTimes: {
      dynamic: 300,
    },
  },
  async headers() {
    return [
      // The page where a user allows an app to access their notes must
      // never be shown inside another site's frame (clickjacking).
      {
        source: "/oauth/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      // Logos and icons in /public aren't content-hashed, so cache them for a
      // day and let the browser revalidate in the background after that.
      {
        source: "/:file*.svg",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Claude used to have a docs page of its own.
      {
        source: "/docs/mcp/claude",
        destination: "/docs/mcp/clients#claude",
        permanent: true,
      },
      // The AI chat box lives on Home; /ai/{chatId} is still a conversation.
      {
        source: "/ai",
        destination: "/dashboard",
        permanent: false,
      },
      {
        source: "/documents",
        destination: "/dashboard",
        permanent: false,
      },
      {
        source: "/quiz/practice",
        destination: "/dashboard",
        permanent: false,
      },
      {
        source: "/quiz/results",
        destination: "/dashboard",
        permanent: false,
      },
      {
        source: "/quiz",
        destination: "/dashboard",
        permanent: false,
      },
      {
        source: "/flashcards",
        destination: "/dashboard",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
