"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Document } from "@/models/types";
import { useEffect, useRef, useState } from "react";
import { useRenameItem } from "@/hooks/use-mutations";
import { File } from "lucide-react";
import { ItemIcon } from "@/components/item-icon";

interface TitleProps {
  initialData: Document;
}

export const Title = ({ initialData }: TitleProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const renameDocument = useRenameItem("documents");

  useEffect(() => {
    setTitle(initialData.title);
  }, [initialData]);

  const setDocumentTitle = (title: string) => {
    if (!initialData.id) return;
    if (title.trim() === "") title = "Untitled";
    setTitle(title);

    renameDocument.mutate({ id: initialData.id, title: title });
  };

  const enableInput = () => {
    if (initialData.deletedAt) return; // read-only in the trash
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

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      disableInput();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setTitle(initialData.title == "" ? "Untitled" : initialData.title);
      setIsEditing(false);
    }
  };

  return (
    <>
      {isEditing ? (
        <Input
          ref={inputRef}
          onClick={enableInput}
          onBlur={disableInput}
          onChange={onChange}
          onKeyDown={onKeyDown}
          value={title}
          className="h-7 w-full max-w-sm px-1.5 py-1 text-sm"
        />
      ) : (
        <Button
          onClick={enableInput}
          variant="ghost"
          size="hug"
          className="h-7 max-w-full gap-x-1.5 px-1.5 text-sm font-normal hover:bg-foreground/[0.055]"
        >
          <ItemIcon
            icon={initialData.icon}
            fallback={File}
            size={16}
          />
          <span className="truncate">{title}</span>
        </Button>
      )}
    </>
  );
};
