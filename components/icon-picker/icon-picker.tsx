"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// The picker (and the emoji library behind it) is only downloaded the first
// time a popover opens, so it adds nothing to the pages themselves.
const loadPanel = () => import("./emoji-panel");
const EmojiPanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => (
    <div className="flex h-[376px] items-center justify-center">
      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground motion-reduce:animate-none" />
    </div>
  ),
});

interface IconPickerProps {
  /** The current emoji, if any ("Remove" is only offered when there is one). */
  icon?: string | null;
  /** Called with the chosen emoji, or null for "Remove". */
  onChange: (icon: string | null) => void;
  /** The element that opens the picker (a button), or anchors it. */
  children: React.ReactNode;
  /**
   * Control the popover from outside, e.g. to open it from a menu item. The
   * child is then only the anchor the popover is placed next to.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
}

/** A popover for choosing an item's emoji icon, like Notion's. */
export const IconPicker = ({
  icon,
  onChange,
  children,
  open,
  onOpenChange,
  align = "start",
}: IconPickerProps) => {
  const [ownOpen, setOwnOpen] = useState(false);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : ownOpen;
  const setOpen = controlled ? onOpenChange ?? (() => {}) : setOwnOpen;

  return (
    <Popover
      open={isOpen}
      onOpenChange={setOpen}
    >
      {controlled ? (
        <PopoverAnchor asChild>{children}</PopoverAnchor>
      ) : (
        <PopoverTrigger
          asChild
          // Start downloading the picker as soon as it's likely to be opened.
          onPointerEnter={loadPanel}
          onFocus={loadPanel}
        >
          {children}
        </PopoverTrigger>
      )}
      <PopoverContent
        align={align}
        collisionPadding={8}
        // React events bubble out of the portal to the trigger's parents,
        // and sidebar rows open on click: keep the picker's clicks inside.
        onClick={(e) => e.stopPropagation()}
        className="w-[312px] p-0"
      >
        <EmojiPanel
          hasIcon={!!icon}
          onSelect={(emoji, keepOpen) => {
            onChange(emoji);
            if (!keepOpen) setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
