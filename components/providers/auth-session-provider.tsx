import { SessionProvider } from "next-auth/react";
import { auth } from "@/auth";

/**
 * Reads the session on the server and hands it to the client so hooks like
 * useCurrentUser have the user on first render. Used only by the layouts
 * that need it, so public pages (/, /login) stay static.
 */
export async function AuthSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  return <SessionProvider session={session}>{children}</SessionProvider>;
}
