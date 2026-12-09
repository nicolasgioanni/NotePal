"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** What a signed-out visitor tried to do. */
export type SignInReason = "vote" | "submit";

/**
 * Shown when a signed-out visitor upvotes or submits. Both links come back
 * to this page afterwards (?next=, see the login page and /demo).
 */
export const SignInDialog = ({
  reason,
  onClose,
}: {
  reason: SignInReason | null;
  onClose: () => void;
}) => (
  <Dialog
    open={reason !== null}
    onOpenChange={(open) => !open && onClose()}
  >
    <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
      <DialogHeader>
        <DialogTitle>
          {reason === "submit" ? "Sign in to submit an idea" : "Sign in to vote"}
        </DialogTitle>
        <DialogDescription>
          Votes and ideas are tied to an account, so each person counts once.
          A demo account needs no sign-up and is deleted after 24 hours; its
          votes and ideas stay.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className="gap-2 sm:gap-0">
        {/* Plain links: both pages should load with a fresh session. */}
        <Button
          asChild
          variant="outline"
        >
          <a href="/demo?next=/ideas">Try the demo</a>
        </Button>
        <Button asChild>
          <a href="/login?next=/ideas">Sign in</a>
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
