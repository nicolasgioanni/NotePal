import Google from "next-auth/providers/google";

import type { NextAuthConfig } from "next-auth";

// Edge-safe config shared with proxy.ts, which only decodes the session
// cookie (no database access).
export default {
  providers: [Google({ allowDangerousEmailAccountLinking: true })],
  callbacks: {
    jwt({ token }) {
      // Demo accounts are deleted after 24 hours; treat them as signed out.
      if (
        typeof token.demoExpiresAt === "number" &&
        Date.now() > token.demoExpiresAt
      ) {
        return null;
      }
      return token;
    },
  },
} satisfies NextAuthConfig;
