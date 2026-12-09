"use client";

import type { LucideIcon } from "lucide-react";
import { IconPicker } from "@/components/icon-picker/icon-picker";
import { ItemIcon } from "@/components/item-icon";
import { useSetIcon } from "@/hooks/use-mutations";
import type { ListEntity } from "@/lib/query-keys";

interface NavRowIconProps {
  entity: ListEntity;
  id: string;
  icon?: string | null;
  /** The default icon for this kind of item. */
  fallback: LucideIcon;
}

/**
 * The icon at the start of a sidebar/dashboard row. Clicking it opens the
 * emoji picker instead of the row, like Notion's page rows.
 */
export const NavRowIcon = ({ entity, id, icon, fallback }: NavRowIconProps) => {
  const setIcon = useSetIcon(entity);

  return (
    <IconPicker
      icon={icon}
      onChange={(next) => setIcon.mutate({ id, icon: next })}
    >
      <button
        type="button"
        aria-label="Change icon"
        title="Change icon"
        // The row itself is a button: don't open it.
        onClick={(e) => e.stopPropagation()}
        className="nav-row-icon"
      >
        <ItemIcon
          icon={icon}
          fallback={fallback}
          className="text-current"
        />
      </button>
    </IconPicker>
  );
};
