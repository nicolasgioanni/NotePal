"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TrashedItem } from "@/hooks/use-live-data";
import { useDeleteForever, useRestoreItem } from "@/hooks/use-mutations";
import type { TreeEntity } from "@/lib/query-keys";
import { DeleteAlertDialog } from "./delete-alert-dialog";

interface TrashBannerProps {
  entity: TreeEntity;
  item: TrashedItem;
}

const action =
  "h-7 rounded-md border border-white/50 px-2.5 text-sm font-medium outline-none transition-colors hover:bg-white/15 focus-visible:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70";

/** Shown across the top of a page that was opened while it's in the trash. */
export function TrashBanner({ entity, item }: TrashBannerProps) {
  const router = useRouter();
  const restore = useRestoreItem();
  const deleteForever = useDeleteForever();
  const [confirming, setConfirming] = useState(false);

  return (
    <div
      role="status"
      className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1.5 bg-destructive px-3 py-2 text-sm text-destructive-foreground"
    >
      <span>This page is in Trash.</span>
      <div className="flex items-center gap-x-2">
        <button
          className={action}
          onClick={() => restore.mutate({ entity, item })}
        >
          Restore
        </button>
        <button
          className={action}
          onClick={() => setConfirming(true)}
        >
          Delete permanently
        </button>
      </div>
      <DeleteAlertDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          router.push("/dashboard");
          deleteForever.mutate({ entity, item });
        }}
      />
    </div>
  );
}
