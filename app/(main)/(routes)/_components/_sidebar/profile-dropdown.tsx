"use client";
import { signOutEverywhere } from "@/lib/sign-out";

import { ChevronDown, Lightbulb, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/hooks/use-current-user";
import { openSettings } from "@/components/settings/sections";

/** Square workspace badge with the user's initial, as in Notion's switcher. */
const WorkspaceBadge = ({
  name,
  className = "h-[22px] w-[22px] text-xs",
}: {
  name?: string | null;
  className?: string;
}) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-[5px] bg-foreground/10 font-semibold uppercase text-muted-foreground ${className}`}
  >
    {name?.trim().charAt(0) || "N"}
  </span>
);

export const ProfileDropdown = () => {
  const user = useCurrentUser();
  const router = useRouter();

  // The link to /ideas is only in the page once the menu is open, which is
  // too late to prefetch it before a quick click. Prefetch its loading
  // state with the sidebar instead.
  useEffect(() => {
    router.prefetch("/ideas");
  }, [router]);

  return (
    <div className="min-w-0 flex-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex h-8 max-w-full items-center gap-2 rounded-md px-1.5 text-left outline-none transition-colors hover:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055]">
            <WorkspaceBadge name={user?.name} />
            <span className="truncate text-sm font-semibold text-foreground">
              {user?.name}
              &apos;s NotePal
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-72"
        >
          <div className="flex items-center gap-2.5 px-2 py-2">
            <WorkspaceBadge
              name={user?.name}
              className="h-9 w-9 text-lg"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">
                {user?.name}&apos;s NotePal
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {user?.email}
              </span>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer"
            // After the menu has closed, so the dialog takes focus cleanly.
            onSelect={() => setTimeout(() => openSettings(), 0)}
          >
            <Settings className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Settings</span>
          </DropdownMenuItem>
          {/* The public page where anyone can post and upvote ideas. */}
          <DropdownMenuItem
            asChild
            className="cursor-pointer"
          >
            <Link href="/ideas">
              <Lightbulb className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Feature requests</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => {
              signOutEverywhere();
            }}
          >
            <LogOut className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
