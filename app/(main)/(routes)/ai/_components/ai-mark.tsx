import Image from "next/image";
import { cn } from "@/lib/utils";

/** NotePal's mark in a round badge: the assistant's face on the AI page. */
export const AiMark = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "relative h-14 w-14 shrink-0 overflow-hidden rounded-full border bg-background shadow-card dark:bg-card",
      className
    )}
  >
    <Image
      src="/logo-light.svg"
      alt=""
      fill
      className="p-2.5 dark:hidden"
    />
    <Image
      src="/logo-dark.svg"
      alt=""
      fill
      className="hidden p-2.5 dark:block"
    />
  </div>
);
