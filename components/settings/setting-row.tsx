"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** Section heading with the hairline under it, as in Notion's settings. */
export const SectionTitle = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <h3
    className={cn(
      "mb-4 border-b pb-3 text-base font-medium text-foreground",
      className
    )}
  >
    {children}
  </h3>
);

/** A setting: its name and explanation on the left, the control on the right. */
export const SettingRow = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <div className="flex items-center justify-between gap-x-6 gap-y-2 py-2.5">
    <div className="min-w-0">
      <p className="text-sm text-foreground">{title}</p>
      {description && (
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </div>
    {children && <div className="shrink-0">{children}</div>}
  </div>
);

/** An on/off switch. */
export const SettingSwitch = ({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Accessible name, since the switch has no text of its own. */
  label: string;
  disabled?: boolean;
}) => (
  <button
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      "flex h-5 w-9 items-center rounded-full p-0.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50",
      checked ? "bg-brand" : "bg-foreground/20"
    )}
  >
    <span
      className={cn(
        "h-4 w-4 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none",
        checked && "translate-x-4"
      )}
    />
  </button>
);

/** A quiet dropdown for choosing one of a few values. */
export function SettingSelect<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  /** `icon` is shown before the label, in the button and in the list. */
  options: { value: T; label: string; icon?: React.ReactNode }[];
  onChange: (value: T) => void;
  /** Accessible name, since the button only shows the current value. */
  label: string;
}) {
  const current = options.find((option) => option.value === value);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={label}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-foreground outline-none transition-colors hover:bg-foreground/[0.055] focus-visible:bg-foreground/[0.055] data-[state=open]:bg-foreground/[0.055]"
        >
          {current?.icon}
          <span>{current?.label}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-[180px]"
      >
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            className="cursor-pointer justify-between gap-4"
            onSelect={() => onChange(option.value)}
          >
            <span className="flex min-w-0 items-center gap-2">
              {option.icon}
              {option.label}
            </span>
            {option.value === value && (
              <Check className="h-4 w-4 text-muted-foreground" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
