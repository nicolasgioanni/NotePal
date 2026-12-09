import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { parseAuthorizeRequest } from "@/lib/oauth/authorize";
import { isLoopback } from "@/lib/oauth/config";
import { appOriginOf } from "@/lib/origin";
import { Consent } from "./consent";

export const metadata: Metadata = {
  title: "Connect an app · NotePal",
  robots: { index: false },
};

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
    <div className="w-full max-w-[420px] rounded-xl border bg-background p-6 shadow-card dark:bg-card">
      <p className="text-sm font-semibold tracking-tight">NotePal</p>
      {children}
    </div>
  </div>
);

/**
 * The OAuth authorization endpoint, as a page: an app (an MCP client such
 * as Claude) sends the user here to ask for access to their notes. The user
 * must be signed in (the proxy sends them through /login and back), sees
 * which app is asking and where it will be sent, and chooses Allow or Deny.
 */
export default async function AuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth();
  const params = await searchParams;
  if (!session?.user?.id) {
    const query = new URLSearchParams(
      Object.entries(params).flatMap(([name, value]) =>
        typeof value === "string" ? [[name, value]] : []
      )
    );
    redirect(`/login?next=${encodeURIComponent(`/oauth/authorize?${query}`)}`);
  }

  const parsed = await parseAuthorizeRequest(params, appOriginOf(await headers()));
  if (!parsed.ok) {
    // The app's request was wrong in a way it can be told about.
    if ("redirect" in parsed) redirect(parsed.redirect);
    return (
      <Frame>
        <h1 className="mt-4 text-lg font-semibold">This app can&apos;t be connected</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {parsed.message}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Nothing was shared. You can close this page.
        </p>
      </Frame>
    );
  }

  const { client, redirectUri } = parsed.request;
  return (
    <Frame>
      <Consent
        clientName={client.name}
        redirectHost={new URL(redirectUri).host}
        local={isLoopback(redirectUri)}
        userName={session.user.name ?? session.user.email ?? "your account"}
        params={params as Record<string, string>}
      />
    </Frame>
  );
}
