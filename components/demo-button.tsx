import Link from "next/link";
import { Button, type ButtonProps } from "@/components/ui/button";

/**
 * Opens /demo, which shows "Setting up your demo" right away while it
 * creates a fresh demo account with sample notes, flashcards and a quiz
 * (see lib/demo.ts), then opens the app.
 */
export function DemoButton({ children, ...props }: ButtonProps) {
  return (
    <Button
      {...props}
      asChild
    >
      <Link href="/demo">{children}</Link>
    </Button>
  );
}
