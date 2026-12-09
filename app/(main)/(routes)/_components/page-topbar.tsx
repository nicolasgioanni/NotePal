import { MobileSidebarButton } from "@/components/mobile-sidebar-button";
import { Skeleton } from "@/components/ui/skeleton";

interface PageTopbarProps {
  /** Small icon shown before the page name. */
  icon?: React.ReactNode;
  /** Page name; a placeholder is shown while it's still loading. */
  title?: string;
  /** Actions pinned to the right edge. */
  children?: React.ReactNode;
}

/**
 * The slim bar at the top of every page: sidebar toggle on small screens,
 * the page's name as a breadcrumb, and page actions on the right.
 */
export function PageTopbar({ icon, title, children }: PageTopbarProps) {
  return (
    <div className="sticky top-0 z-10 flex h-11 shrink-0 items-center justify-between gap-x-2 bg-background px-3">
      <div className="flex min-w-0 items-center gap-x-1">
        <MobileSidebarButton />
        <div className="flex min-w-0 items-center gap-x-1.5 px-1.5 text-sm [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
          {icon}
          {title === undefined ? (
            <Skeleton className="h-4 w-32 rounded" />
          ) : (
            <span className="truncate">{title}</span>
          )}
        </div>
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-x-1">{children}</div>
      )}
    </div>
  );
}
