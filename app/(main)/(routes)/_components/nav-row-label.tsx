"use client";

import { useRef, useState, type RefObject } from "react";

interface NavRowLabelProps {
  label: string;
  /** While true the name is a text input in the same spot. */
  renaming: boolean;
  /** Called with the trimmed new name, only if it's non-empty and changed. */
  onRename: (title: string) => void;
  /** Called when renaming ends, whether it saved or was cancelled. */
  onDone: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

/**
 * State for renaming a row from its "..." menu. The input shows up as soon
 * as "Rename" is chosen, but the menu still traps focus until it has closed,
 * so focus moves to the input from the menu's onCloseAutoFocus. Focusing it
 * any earlier gets undone by the menu, and the input would never be active.
 */
export const useInlineRename = () => {
  const [renaming, setRenaming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return {
    renaming,
    inputRef,
    start: () => setRenaming(true),
    stop: () => setRenaming(false),
    /** Pass to the menu's onCloseAutoFocus. */
    onMenuClosed: (event: Event) => {
      // Never send focus back to the "..." button (it would reopen on Enter).
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    },
  };
};

/** A sidebar row's name, which can be renamed in place like Notion's rows. */
export const NavRowLabel = ({
  label,
  renaming,
  onRename,
  onDone,
  inputRef,
}: NavRowLabelProps) => {
  if (!renaming) return <span className="truncate">{label}</span>;
  return (
    <RenameInput
      label={label}
      onRename={onRename}
      onDone={onDone}
      inputRef={inputRef}
    />
  );
};

const RenameInput = ({
  label,
  onRename,
  onDone,
  inputRef,
}: Omit<NavRowLabelProps, "renaming">) => {
  // Enter and Escape both end in a blur; only the first one counts.
  const finished = useRef(false);

  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    const title = inputRef.current?.value.trim() ?? "";
    if (save && title && title !== label) onRename(title);
    onDone();
  };

  return (
    <input
      ref={inputRef}
      defaultValue={label}
      aria-label="Rename"
      maxLength={200}
      spellCheck={false}
      autoComplete="off"
      // The row itself is a button: don't open it or toggle the folder.
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter") {
          e.preventDefault();
          finish(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finish(false);
        }
      }}
      className="nav-row-input"
    />
  );
};
