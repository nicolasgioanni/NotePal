"use client";

import { Document } from "@/models/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Title } from "./title";
import { MobileSidebarButton } from "@/components/mobile-sidebar-button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { MobileChatbarButton } from "@/components/mobile-chatbar-button";
import { FavoriteButton } from "../../../../_components/favorite-button";
import { Share } from "../../../../_components/share";
import { PageMenu } from "./page-menu";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useChatCollapsed } from "@/hooks/use-chat-collapsed";
import { cn } from "@/lib/utils";

interface NavbarProps {
  initialData?: Document;
}

export const Navbar = ({ initialData }: NavbarProps) => {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const { collapsed: isChatCollapsed, setCollapsed } = useChatCollapsed();
  if (!initialData) return <Navbar.Skeleton />;

  return (
    <div className="sticky top-0 flex h-11 shrink-0 items-center justify-between gap-x-2 px-3">
      <div className="flex min-w-0 flex-grow items-center gap-x-1">
        <MobileSidebarButton />
        <div className="min-w-0 flex-1 truncate">
          <Title initialData={initialData} />
        </div>
      </div>

      {/* A note in the trash is read-only: nothing to share, export or chat about. */}
      {!initialData.deletedAt && (
        <div className="flex shrink-0 items-center gap-x-1">
          <FavoriteButton
            entity="documents"
            id={initialData.id}
          />
          <Share
            type="note"
            item={initialData}
          />
          <PageMenu note={initialData} />
          <MobileChatbarButton />
          {/* Opens the chat panel beside the note when it's closed. Always
              there on desktop, so it grows in and out with the panel and the
              buttons beside it move over instead of jumping. */}
          {isDesktop && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="hug"
                  variant="ghost"
                  onClick={() => setCollapsed(false)}
                  aria-label="Open chat"
                  tabIndex={isChatCollapsed ? undefined : -1}
                  className={cn(
                    "h-7 shrink-0 overflow-hidden text-muted-foreground transition-[width,margin,opacity,visibility,background-color,color] duration-200 ease-in-out hover:bg-foreground/[0.07]",
                    isChatCollapsed ? "w-7" : "invisible -ml-1 w-0 opacity-0"
                  )}
                >
                  <MessageCircle className="h-[18px] w-[18px] shrink-0" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Open chat</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
    </div>
  );
};

Navbar.Skeleton = function NavbarSkeleton() {
  return (
    <div className="sticky top-0 flex h-11 shrink-0 items-center px-3">
      <Skeleton className="h-4 w-40 rounded" />
    </div>
  );
};
