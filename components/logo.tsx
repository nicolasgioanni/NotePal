import Link from "next/link";
import { inter as font } from "@/lib/fonts";

import { cn } from "@/lib/utils";

export const Logo = () => {
  return (
    <div className="flex items-center gap-x-2">
      <Link href="/">
        <p className={cn("text-xl font-bold tracking-tight", font.className)}>NotePal</p>
      </Link>
    </div>
  );
};
