"use client";
import { Navbar } from "./_components/_navbar/navbar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useDocumentById } from "@/hooks/use-live-data";
import { useParams } from "next/navigation";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { useLayoutEffect, useRef, useState } from "react";
import { ImperativePanelHandle } from "react-resizable-panels";
import { cn } from "@/lib/utils";
import { ChatBar } from "@/app/(main)/(routes)/documents/[documentId]/_components/_chat/chatbar";
import { useChatCollapsed } from "@/hooks/use-chat-collapsed";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ItemGate } from "@/components/item-gate";
import { TrashBanner } from "../../_components/trash-banner";

/** The chat panel's width when open, as a share of the page. */
const CHAT_SIZE = 26;

const EditorLayout = ({ children }: { children: React.ReactNode }) => {
  const documentId = useParams().documentId as string;
  const { document, isLoading } = useDocumentById(documentId);
  // Remembered across notes, so a closed chat stays closed in the next one.
  const {
    collapsed: isChatCollapsed,
    setCollapsed,
    ready,
  } = useChatCollapsed();
  // While the page hydrates the panel reports its default (open) state,
  // which mustn't replace the remembered one.
  const setIsChatCollapsed = (value: boolean) => {
    if (ready) setCollapsed(value);
  };
  const isDesktop = useMediaQuery("(min-width: 768px)");
  // A note in the trash is read-only, and the chat can't use it.
  const inTrash = !!document?.deletedAt;

  const chatRef = useRef<ImperativePanelHandle>(null);
  // The panel slides open and closed, but follows the pointer directly
  // while its edge is dragged.
  const [isDragging, setIsDragging] = useState(false);

  // The panel follows the remembered choice. It already starts in the right
  // state, except after a reload, when the choice is only read once the
  // page is in the browser. That happens before the first paint, so a closed
  // chat is never seen open.
  useLayoutEffect(() => {
    const panel = chatRef.current;
    if (!panel || panel.isCollapsed() === isChatCollapsed) return;
    if (isChatCollapsed) panel.collapse();
    else panel.expand(CHAT_SIZE);
  }, [isChatCollapsed]);

  return (
    <ItemGate
      id={documentId}
      found={!!document}
      isLoading={isLoading}
    >
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel
          defaultSize={isChatCollapsed ? 100 : 100 - CHAT_SIZE}
          // In step with the chat, or the note would jump as it starts.
          className={cn(
            !isDragging && "transition-[flex-grow] duration-200 ease-in-out"
          )}
        >
          <div className="h-full flex flex-col w-full">
            {isLoading ? <Navbar.Skeleton /> : <Navbar initialData={document} />}
            {document && inTrash && (
              <TrashBanner
                entity="documents"
                item={document}
              />
            )}

            <ScrollArea className="flex-1">
              <main className="h-full">{children}</main>
            </ScrollArea>
          </div>
        </ResizablePanel>
        <ResizableHandle
          onDragging={setIsDragging}
          className={cn(
            (!isDesktop || inTrash || isChatCollapsed) && "hidden"
          )}
        />
        <ResizablePanel
          ref={chatRef}
          defaultSize={isChatCollapsed ? 0 : CHAT_SIZE}
          collapsible
          minSize={20}
          maxSize={70}
          onCollapse={() => {
            setIsChatCollapsed(true);
          }}
          onExpand={() => {
            setIsChatCollapsed(false);
          }}
          className={cn(
            "group/chat",
            // Closed, it has no width at all: the button that opens it is in
            // the note's top bar.
            isChatCollapsed ? "min-w-0" : "min-w-[280px]",
            !isDragging &&
              "transition-[flex-grow,min-width] duration-200 ease-in-out",
            (!isDesktop || inTrash) && "hidden"
          )}
        >
          {/* Keeps its width while the panel slides, so the chat is covered
              and uncovered instead of reflowing. Closed, it stays as it was
              but can't be seen or focused. */}
          <div
            className={cn(
              "flex h-full min-w-[280px] flex-col transition-[visibility] duration-200",
              isChatCollapsed && "invisible"
            )}
          >
            <ChatBar onToggleChat={() => setIsChatCollapsed(!isChatCollapsed)} />
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </ItemGate>
  );
};

export default EditorLayout;
