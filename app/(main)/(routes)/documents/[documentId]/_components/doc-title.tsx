"use client";

import { useState, useRef, useEffect } from "react";
import { Document } from "@/models/types";
import TextareaAutosize from "react-textarea-autosize";
import { Skeleton } from "@/components/ui/skeleton";
import { useRenameItem, useSetIcon } from "@/hooks/use-mutations";
import { IconPicker } from "@/components/icon-picker/icon-picker";
import { Smile } from "lucide-react";
import { cn } from "@/lib/utils";

interface DocTitleProps {
  initialData?: Document;
}

export const DocTitle = ({ initialData }: DocTitleProps) => {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const renameDocument = useRenameItem("documents");
  const setIcon = useSetIcon("documents");

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
    }
  }, [initialData]);

  const setDocumentTitle = (title: string) => {
    if (!initialData || !initialData.id) return;
    if (title.trim() === "") title = "Untitled";
    setTitle(title);

    renameDocument.mutate({ id: initialData.id, title: title });
  };

  const enableInput = () => {
    if (!initialData || initialData.deletedAt) return; // read-only in the trash
    setIsEditing(true);
    setTimeout(() => {
      setTitle(initialData.title);
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(0, inputRef.current.value.length);
    }, 0);
  };

  const disableInput = () => {
    setDocumentTitle(title);
    setIsEditing(false);
  };

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTitle(e.target.value);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      disableInput();
    }
    if (e.key === "Escape") {
      if (!initialData) return;
      e.preventDefault();
      setTitle(initialData.title == "" ? "Untitled" : initialData.title);
      setIsEditing(false);
    }
  };

  if (!initialData) {
    return (
      <div className="pt-16 md:pt-20">
        <DocTitle.Skeleton />
      </div>
    );
  }

  const icon = initialData.icon;

  return (
    <div className="group/title">
      {/* One button for both states, so the picker stays put when "Random"
          turns "Add icon" into the icon itself. */}
      <div
        className={cn(
          "flex items-end",
          icon ? "h-[112px] md:h-[128px]" : "h-16 md:h-20"
        )}
      >
        <IconPicker
          icon={icon}
          onChange={(next) =>
            setIcon.mutate({ id: initialData.id!, icon: next })
          }
        >
          {icon ? (
            <button
              type="button"
              aria-label="Change icon"
              className="emoji -ml-1 mb-1 h-[84px] w-[84px] rounded-lg text-[72px] outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055]"
            >
              {icon}
            </button>
          ) : (
            <button
              type="button"
              className="-ml-1.5 mb-1 flex h-7 items-center gap-x-1.5 rounded-md px-1.5 text-sm text-muted-foreground opacity-0 outline-none transition hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] focus-visible:opacity-100 group-hover/title:opacity-100 data-[state=open]:bg-foreground/[0.055] data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <Smile className="h-4 w-4" />
              Add icon
            </button>
          )}
        </IconPicker>
      </div>
      <div className="flex min-h-12 justify-start text-[40px] font-bold leading-[1.2] tracking-[-0.01em]">
        {isEditing ? (
          <TextareaAutosize
            ref={inputRef}
            onBlur={disableInput}
            onKeyDown={onKeyDown}
            value={title}
            onChange={onChange}
            className="bg-transparent break-words outline-none resize-none w-full"
          />
        ) : (
          <div
            onClick={enableInput}
            className="cursor-pointer content"
          >
            {title}
          </div>
        )}
      </div>
    </div>
  );
};

DocTitle.Skeleton = function DocTitleSkeleton() {
  return <Skeleton className="h-12 w-1/2 rounded-lg" />;
};
