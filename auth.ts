import NextAuth, { CredentialsSignin } from "next-auth";
import { FirestoreAdapter } from "@auth/firebase-adapter";
import Credentials from "next-auth/providers/credentials";
import Resend from "next-auth/providers/resend";
import { after } from "next/server";
import authConfig from "./auth.config";
import {
  getUserById,
  startGettingStarted,
  updateUserById,
} from "@/db/firebase/user-store";
import { adminDb } from "@/lib/firebase-admin";
import { createDemoUser, deleteExpiredDemoUsers } from "@/lib/demo";
import { rateLimit } from "@/lib/ratelimit";

class TooManyDemos extends CredentialsSignin {
  code = "too_many_demos";
}

// Config is created lazily (per request) so that `next build` does not need
// the Firebase Admin credentials, which are only read on first use.
export const { handlers, signIn, signOut, auth } = NextAuth(() => ({
  events: {
    // New accounts get the "Getting started" checklist; accounts that were
    // already here when it shipped don't (see lib/getting-started.ts).
    async createUser({ user }) {
      if (!user.id) return;
      await startGettingStarted(user.id).catch((error) =>
        console.error("Couldn't start the checklist:", error)
      );
    },
    async linkAccount({ user }) {
      if (!user.id) return;
      await updateUserById(user.id, { emailVerified: new Date() });
    },
  },
  callbacks: {
    async session({ token, session }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
      }
      if (typeof token.demoExpiresAt === "number") {
        session.user.isDemo = true;
        session.user.demoExpiresAt = token.demoExpiresAt;
      }
      return session;
    },
    async jwt({ token, trigger, user }) {
      if (!token.sub) return token;

      if (trigger === "signIn" && user?.demoExpiresAt) {
        token.demoExpiresAt = user.demoExpiresAt;
      }
      // Demo accounts are deleted when they expire, so end the session too.
      if (
        typeof token.demoExpiresAt === "number" &&
        Date.now() > token.demoExpiresAt
      ) {
        return null;
      }

      // This callback runs on every auth() call. Only read Firestore when the
      // stored name can actually have changed (sign-in, or session.update()
      // after onboarding) instead of on every request.
      if (trigger !== "signIn" && trigger !== "signUp" && trigger !== "update") {
        return token;
      }

      const existingUser = await getUserById(token.sub);

      if (!existingUser) {
        return null;
      }
      token.name = existingUser.name;

      return token;
    },
  },
  // Shares the Admin app (and credentials) with the rest of the server code.
  adapter: FirestoreAdapter({ firestore: adminDb() }),
  session: { strategy: "jwt" },
  providers: [
    Resend({ from: "no-reply@mynotepal.ai" }),
    // "Try the demo": no credentials, each click makes a fresh demo account.
    Credentials({
      id: "demo",
      name: "Demo",
      credentials: {},
      async authorize(_credentials, request) {
        if (await rateLimit("demo", request.headers)) {
          throw new TooManyDemos();
        }
        const user = await createDemoUser(request.headers);
        // Tidy up old demo accounts once the response has been sent.
        after(() =>
          deleteExpiredDemoUsers().catch((error) =>
            console.error("Demo cleanup failed:", error)
          )
        );
        return { ...user, isDemo: true };
      },
    }),
    ...authConfig.providers,
  ],
  secret: process.env.AUTH_SECRET,
  pages: {
    signIn: "/login",
    verifyRequest: "/verify-email",
  },
}));
