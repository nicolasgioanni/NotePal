"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { answerAuthorization } from "@/db/firebase/oauth";

/** "<App> wants to access your NotePal notes", with Allow and Deny. */
export function Consent({
  clientName,
  redirectHost,
  local,
  userName,
  params,
}: {
  clientName: string;
  /** Where the browser is sent after the answer, e.g. "claude.ai". */
  redirectHost: string;
  /** The app receives the answer on this computer (localhost). */
  local: boolean;
  userName: string;
  /** The request exactly as the page was opened with; checked again on the server. */
  params: Record<string, string>;
}) {
  const [answering, setAnswering] = useState<"allow" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answer = async (allow: boolean) => {
    setAnswering(allow ? "allow" : "deny");
    setError(null);
    try {
      const result = await answerAuthorization(params, allow);
      if ("error" in result) {
        setError(result.error);
        setAnswering(null);
        return;
      }
      window.location.assign(result.redirect);
    } catch {
      setError("Something went wrong. Try again.");
      setAnswering(null);
    }
  };

  return (
    <>
      <h1 className="mt-4 text-lg font-semibold leading-snug">
        {clientName} wants to access your NotePal notes
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">Signed in as {userName}.</p>

      <div className="mt-4 rounded-lg border px-3.5 py-3 text-sm leading-relaxed">
        <p className="font-medium text-foreground">If you allow, {clientName} can:</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Search and read your notes, flashcard decks and quizzes</li>
          <li>Create notes, folders, decks and quizzes, and add to or edit your notes</li>
          <li>Rename, move and favorite them, and move them to the trash</li>
        </ul>
        <p className="mt-2.5 text-muted-foreground">
          It can&apos;t delete anything for good: what it deletes stays in
          your trash for 30 days. It also can&apos;t change your account or
          see your API keys. You can disconnect it at any time in Settings
          &gt; Connected apps.
        </p>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        After you answer you will be sent to{" "}
        <span className="break-all font-medium text-foreground">{redirectHost}</span>.
        {local &&
          " That is an app on this computer. Allow it only if you just started connecting an app here yourself."}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="mt-5 flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          disabled={answering !== null}
          onClick={() => answer(false)}
        >
          {answering === "deny" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Deny
        </Button>
        <Button
          className="flex-1"
          disabled={answering !== null}
          onClick={() => answer(true)}
        >
          {answering === "allow" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Allow
        </Button>
      </div>
    </>
  );
}
