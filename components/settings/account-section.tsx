"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteAccount,
  getSignInMethods,
  updateUser,
} from "@/db/firebase/user";
import { DELETE_ACCOUNT_CONFIRMATION, MAX_NAME_LENGTH } from "@/lib/settings";
import { signOutEverywhere } from "@/lib/sign-out";
import { SectionTitle, SettingRow } from "./setting-row";

/** The picture from the sign-in provider, or the user's initial. */
export const UserAvatar = ({
  name,
  image,
  className,
}: {
  name?: string | null;
  image?: string | null;
  className: string;
}) =>
  image ? (
    // A provider-hosted avatar: not worth routing through the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image}
      alt=""
      referrerPolicy="no-referrer"
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-foreground/10 font-semibold uppercase text-muted-foreground ${className}`}
    >
      {name?.trim().charAt(0) || "N"}
    </span>
  );

const NameField = () => {
  const session = useSession();
  const savedName = session.data?.user?.name ?? "";
  const [name, setName] = useState(savedName);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const next = name.trim();
    if (!next) return setName(savedName);
    if (next === savedName || saving) return;

    setSaving(true);
    try {
      await updateUser({ name: next });
      // Re-reads the name into the session, which the sidebar shows. (An
      // argument is needed: without one Auth.js only re-fetches the session.)
      await session.update({});
      setName(next);
      toast.success("Name updated.");
    } catch (error) {
      console.error("Couldn't update the name.", error);
      setName(savedName);
      toast.error("Couldn't update your name.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 flex-1">
      <label
        htmlFor="settings-name"
        className="mb-1 block text-xs text-muted-foreground"
      >
        Preferred name
      </label>
      <Input
        id="settings-name"
        value={name}
        maxLength={MAX_NAME_LENGTH}
        disabled={saving}
        className="max-w-[260px]"
        onChange={(e) => setName(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
};

const DeleteAccount = () => {
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const confirmed = confirmation.trim() === DELETE_ACCOUNT_CONFIRMATION;

  const onDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccount(confirmation.trim());
      // Leaves the app; the session cookie and local copy of the notes go too.
      await signOutEverywhere();
    } catch (error) {
      console.error("Couldn't delete the account.", error);
      toast.error("Couldn't delete your account. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open) setConfirmation("");
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          Delete my account
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes your notes, folders, flashcards, quizzes
            and your account. It can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form
          className="flex flex-col gap-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirmed && !deleting) onDelete();
          }}
        >
          <div>
            <label
              htmlFor="delete-confirmation"
              className="mb-1.5 block text-xs text-muted-foreground"
            >
              Type{" "}
              <span className="font-semibold text-foreground">
                {DELETE_ACCOUNT_CONFIRMATION}
              </span>{" "}
              to confirm
            </label>
            <Input
              id="delete-confirmation"
              value={confirmation}
              autoComplete="off"
              disabled={deleting}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </div>
          <AlertDialogFooter className="gap-y-2">
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={!confirmed || deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Permanently delete account
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export function AccountSection() {
  const user = useSession().data?.user;
  const signInMethods = useQuery({
    queryKey: ["signInMethods", user?.id],
    queryFn: () => getSignInMethods(),
    enabled: !!user?.id,
    staleTime: Infinity,
  });

  return (
    <div>
      <SectionTitle>My account</SectionTitle>
      <div className="flex items-center gap-x-4 pb-2">
        <UserAvatar
          name={user?.name}
          image={user?.image}
          className="h-14 w-14 text-2xl"
        />
        {/* Remounts when the saved name changes, so the field follows it. */}
        <NameField key={user?.name} />
      </div>
      <p className="pb-6 text-xs text-muted-foreground">
        Your workspace is named after you: &ldquo;{user?.name}&rsquo;s
        NotePal&rdquo;.
      </p>

      {user?.isDemo && (
        <div className="mb-6 flex gap-x-2.5 rounded-lg border bg-sidebar px-3 py-2.5">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">
              This is a demo account.
            </span>{" "}
            It expires 24 hours after it was created
            {user.demoExpiresAt &&
              `, on ${new Date(user.demoExpiresAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}`}
            . Everything in it is deleted then.
          </p>
        </div>
      )}

      <SectionTitle>Account security</SectionTitle>
      <SettingRow
        title="Email"
        description={user?.email ?? "Demo accounts don't have an email."}
      />
      <SettingRow
        title="Sign-in method"
        description={
          signInMethods.data?.join(", ") ??
          (signInMethods.isError ? "Couldn't load this." : "Loading...")
        }
      />
      <SettingRow
        title="Log out"
        description="Sign out of NotePal on this device."
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => signOutEverywhere()}
        >
          Log out
        </Button>
      </SettingRow>

      <SectionTitle className="mt-8">Danger zone</SectionTitle>
      <SettingRow
        title="Delete my account"
        description="Permanently delete the account and everything in it."
      >
        <DeleteAccount />
      </SettingRow>
    </div>
  );
}
