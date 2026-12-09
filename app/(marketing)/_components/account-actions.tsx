// util imports
import { DEFAULT_LOGIN_REDIRECT } from "@/routes";
import { cn } from "@/lib/utils";

// next imports
import Link from "next/link";

// ui imports
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DemoButton } from "@/components/demo-button";
import { OpeningApp } from "./opening-app";

/**
 * The buttons under the hero and in the closing section. A signed-in
 * visitor gets "Open NotePal" in place of the other two: the page is
 * static, so all three are in it and landing.css shows the right ones
 * (see SignedInHint).
 */
export function AccountActions({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-3",
        className
      )}
      style={style}
    >
      <DemoButton
        size="lg"
        className="lp-signed-out h-11 min-w-[156px] px-5 text-[15px]"
      >
        Try the demo
        <ArrowRight className="ml-2 h-4 w-4" />
      </DemoButton>
      {/* /dashboard sends signed-out visitors to the login page. */}
      <Button
        asChild
        variant="outline"
        size="lg"
        className="lp-signed-out h-11 bg-background px-5 text-[15px]"
      >
        <Link href="/dashboard">Sign in</Link>
      </Button>
      <Button
        asChild
        size="lg"
        className="lp-signed-in h-11 min-w-[156px] px-5 text-[15px]"
      >
        <Link href={DEFAULT_LOGIN_REDIRECT}>
          Open NotePal
          <ArrowRight className="ml-2 h-4 w-4" />
          <OpeningApp />
        </Link>
      </Button>
    </div>
  );
}
