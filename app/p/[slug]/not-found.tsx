import Link from "next/link";
import { FileX } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown for links that never existed and for pages that were unpublished or deleted. */
export default function PublishedNoteNotFound() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
      <FileX
        className="mb-4 h-9 w-9 text-muted-foreground"
        strokeWidth={1.5}
      />
      <h1 className="mb-1 text-xl font-semibold">This page isn&apos;t available</h1>
      <p className="mb-6 max-w-sm text-sm text-muted-foreground">
        The link may be wrong, or the page&apos;s owner has unpublished or
        deleted it.
      </p>
      <Button
        asChild
        variant="outline"
        size="sm"
      >
        <Link href="/">Go to NotePal</Link>
      </Button>
    </div>
  );
}
