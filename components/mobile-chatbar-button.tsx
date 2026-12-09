"use client";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { NoteChat } from "@/app/(main)/(routes)/documents/[documentId]/_components/_chat/note-chat";

export const MobileChatbarButton = () => {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isDesktop) {
      setOpen(false);
    }
  }, [isDesktop]);

  return (
    <div className={cn(isDesktop && "hidden")}>
      <Sheet
        open={open && !isDesktop}
        onOpenChange={setOpen}
      >
        <SheetTrigger asChild>
          <Button
            size="hug"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:bg-foreground/[0.07]"
          >
            <MessageCircle className="h-[18px] w-[18px]" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          className="flex w-[85%] flex-col gap-0 p-0 sm:max-w-md"
          onCloseAutoFocus={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Chat</SheetTitle>
          </SheetHeader>
          {/* The space at the end of the header is for the close button. */}
          <NoteChat trailing={<div className="w-7" />} />
        </SheetContent>
      </Sheet>
    </div>
  );
};
