"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Globe } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { publishItem, unpublishItem } from "@/db/firebase/publish";
import { useCurrentUser } from "@/hooks/use-current-user";
import { reportGettingStarted } from "@/hooks/use-getting-started";
import {
  publishableEntities,
  queryKeys,
  type PublishableType,
} from "@/lib/query-keys";

interface ShareProps {
  type: PublishableType;
  /** The note, deck or quiz. */
  item: { id?: string; publishedSlug?: string | null };
}

/** What the popover says about each kind of item. */
const COPY: Record<
  PublishableType,
  { name: string; published: string; unpublished: string }
> = {
  note: {
    name: "note",
    published:
      "Anyone with the link can view this note. Your edits show up there as you make them.",
    unpublished:
      "Create a public, view-only page for this note. Anyone with the link can read it without signing in.",
  },
  deck: {
    name: "deck",
    published:
      "Anyone with the link can study this deck. Your edits show up there as you make them.",
    unpublished:
      "Create a public page for this deck. Anyone with the link can study the cards without signing in.",
  },
  quiz: {
    name: "quiz",
    published:
      "Anyone with the link can take this quiz. Their answers aren't saved. Your edits show up there as you make them.",
    unpublished:
      "Create a public page for this quiz. Anyone with the link can take it without signing in. Their answers aren't saved.",
  },
};

/**
 * "Share" in the top bar of a note, deck or quiz: publish it as a public
 * page, copy or open its link, and unpublish it again.
 */
export const Share = ({ type, item }: ShareProps) => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyFor = COPY[type];
  const slug = item.publishedSlug ?? null;
  const url = slug ? `${window.location.origin}/p/${slug}` : "";

  // The server decides the slug, so there's nothing to show optimistically.
  // Once it answers, update the cached item without waiting for the listener.
  const setSlug = (publishedSlug: string | null) =>
    queryClient.setQueryData<ShareProps["item"] | null>(
      queryKeys[publishableEntities[type]].detail(userId, item.id),
      (cached) => (cached ? { ...cached, publishedSlug } : cached)
    );

  const run = async (action: () => Promise<string | null>, failed: string) => {
    if (!item.id || pending) return;
    setPending(true);
    try {
      setSlug(await action());
    } catch (error) {
      console.error(failed, error);
      toast.error(failed);
    } finally {
      setPending(false);
    }
  };

  const publish = () =>
    run(async () => {
      const published = await publishItem(type, item.id!);
      if (type === "note") reportGettingStarted("publish");
      return published;
    }, `Couldn't publish the ${copyFor.name}.`);

  const unpublish = () =>
    run(async () => {
      await unpublishItem(type, item.id!);
      return null;
    }, `Couldn't unpublish the ${copyFor.name}.`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="hug"
          title={slug ? "Published to the web" : undefined}
          data-gs={type === "note" ? "share" : undefined}
          className="h-7 gap-x-1.5 px-2 text-sm font-normal hover:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055]"
        >
          {slug && <Globe className="h-3.5 w-3.5 text-brand" />}
          Share
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[360px] max-w-[calc(100vw-24px)] p-0"
      >
        {slug ? (
          <div className="flex flex-col gap-y-3 p-4">
            <div className="flex items-start gap-x-2.5">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div className="min-w-0">
                <p className="text-sm font-medium">Published to the web</p>
                <p className="text-xs text-muted-foreground">
                  {copyFor.published}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-x-1.5">
              <input
                readOnly
                value={url}
                aria-label="Public link"
                onFocus={(e) => e.currentTarget.select()}
                className="h-8 min-w-0 flex-1 rounded-md border border-input bg-foreground/[0.03] px-2 text-xs text-muted-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring/60"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={copy}
                className="w-[84px] shrink-0 gap-x-1.5 px-0 text-xs"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>

            <div className="flex items-center justify-between gap-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={unpublish}
                disabled={pending}
                className="-ml-2 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                {pending ? "Unpublishing..." : "Unpublish"}
              </Button>
              <Button
                asChild
                size="sm"
                className="gap-x-1.5 text-xs"
              >
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center px-6 pb-5 pt-7 text-center">
            <Globe
              className="mb-3 h-8 w-8 text-muted-foreground"
              strokeWidth={1.5}
            />
            <p className="text-sm font-medium">Publish to web</p>
            <p className="mb-4 mt-1 text-xs text-muted-foreground">
              {copyFor.unpublished}
            </p>
            <Button
              size="sm"
              onClick={publish}
              disabled={pending}
              className="w-full"
            >
              {pending ? "Publishing..." : "Publish"}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
