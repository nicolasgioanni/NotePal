"use client";

// util imports
import { useEffect, useState } from "react";
import { useScrollTop } from "@/hooks/use-scroll-top";
import { DEFAULT_LOGIN_REDIRECT } from "@/routes";
import { cn } from "@/lib/utils";

// next imports
import Link from "next/link";

// ui imports
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { DemoButton } from "@/components/demo-button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { OpeningApp } from "./opening-app";
import { ThemeToggle } from "./theme-toggle";

interface NavLink {
  label: string;
  description: string;
  /** "#id" for a section of this page, a path for another page. */
  href: string;
}

const groups: { title: string; links: NavLink[] }[] = [
  {
    title: "Product",
    links: [
      {
        label: "AI chat",
        description: "Ask questions and get answers with links to your notes.",
        href: "#chat",
      },
      {
        label: "Notes editor",
        description: "Slash commands, Markdown shortcuts and Ask AI.",
        href: "#editor",
      },
      {
        label: "Flashcards",
        description: "Generate a deck from a note and study it card by card.",
        href: "#flashcards",
      },
      {
        label: "Quizzes",
        description: "Generate a quiz from a note and review your attempts.",
        href: "#quizzes",
      },
      {
        label: "More features",
        description: "Search, folders, publishing, import and export, trash.",
        href: "#more",
      },
      {
        label: "How it works",
        description: "Write notes, generate study sets, then practise.",
        href: "#how-it-works",
      },
    ],
  },
  {
    title: "Developers",
    links: [
      {
        label: "Docs",
        description: "Quickstart, authentication, AI usage and models.",
        href: "/docs",
      },
      {
        label: "API reference",
        description: "Every endpoint of the NotePal API.",
        href: "/docs/api",
      },
      {
        label: "MCP server setup",
        description: "Connect Claude, Cursor or another MCP client.",
        href: "/docs/mcp/clients",
      },
    ],
  },
];

/** Other pages of the site, as plain links after the menus. */
const pageLinks = [
  { label: "Guides", href: "/guides" },
  { label: "Feature requests", href: "/ideas" },
];

/** Section links stay plain anchors so SmoothAnchors can glide to them. */
function NavAnchor({
  href,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return href.startsWith("#") ? (
    <a
      href={href}
      {...props}
    />
  ) : (
    <Link
      href={href}
      {...props}
    />
  );
}

/**
 * Hovering opens a menu, so a mouse click on the open trigger would
 * otherwise close it again. Touch and keyboard still toggle.
 */
const keepOpenOnMouseClick = (event: React.MouseEvent<HTMLButtonElement>) => {
  if (
    event.currentTarget.dataset.state === "open" &&
    (event.nativeEvent as PointerEvent).pointerType === "mouse"
  ) {
    event.preventDefault();
  }
};

function DesktopNav() {
  return (
    <NavigationMenu
      aria-label="Main"
      className="hidden md:flex"
    >
      <NavigationMenuList>
        {groups.map(({ title, links }) => (
          <NavigationMenuItem key={title}>
            <NavigationMenuTrigger onClick={keepOpenOnMouseClick}>
              {title}
            </NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul
                className={cn(
                  "grid gap-0.5 p-1.5",
                  links.length > 3 ? "w-[520px] grid-cols-2" : "w-[300px]"
                )}
              >
                {links.map(({ label, description, href }) => (
                  <li key={href}>
                    <NavigationMenuLink asChild>
                      <NavAnchor
                        href={href}
                        className="block rounded-md px-2.5 py-2 outline-none transition-colors hover:bg-accent focus-visible:bg-accent"
                      >
                        <span className="block text-sm font-medium text-foreground">
                          {label}
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
                          {description}
                        </span>
                      </NavAnchor>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
        {pageLinks.map(({ label, href }) => (
          <NavigationMenuItem key={href}>
            <NavigationMenuLink
              asChild
              className={navigationMenuTriggerStyle()}
            >
              <Link href={href}>{label}</Link>
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

const sheetLinkClass =
  "flex min-h-9 items-center rounded-md px-2 text-[15px] outline-none transition-colors hover:bg-accent focus-visible:bg-accent";

/** Phones and small tablets: the same links in a sheet. */
function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
    >
      <SheetTrigger className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.055] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 md:hidden">
        <Menu className="h-[18px] w-[18px]" />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent className="flex w-[300px] max-w-[85vw] flex-col gap-0 overflow-y-auto p-0">
        <SheetTitle className="px-5 pb-2 pt-4 text-[15px]">Menu</SheetTitle>
        <SheetDescription className="sr-only">
          Links to the sections of this page, the docs, the guides and feature
          requests.
        </SheetDescription>

        <nav
          aria-label="Main"
          className="flex flex-col gap-y-4 px-3 py-2"
        >
          {groups.map(({ title, links }) => (
            <div key={title}>
              <h2 className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                {title}
              </h2>
              <ul>
                {links.map(({ label, href }) => (
                  <li key={href}>
                    <NavAnchor
                      href={href}
                      onClick={close}
                      className={sheetLinkClass}
                    >
                      {label}
                    </NavAnchor>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <ul>
            {pageLinks.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={close}
                  className={sheetLinkClass}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-y-2 border-t p-4">
          <Button
            asChild
            variant="outline"
            className="lp-signed-out"
          >
            <Link
              href="/dashboard"
              onClick={close}
            >
              Sign in
            </Link>
          </Button>
          <DemoButton
            onClick={close}
            className="lp-signed-out"
          >
            Try the demo
          </DemoButton>
          <Button
            asChild
            className="lp-signed-in"
          >
            {/* The menu stays open: closing it would take OpeningApp away
                with it, and the app replaces the page anyway. */}
            <Link href={DEFAULT_LOGIN_REDIRECT}>
              Open NotePal
              <OpeningApp />
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** True while the page's dark band (the #more section) is under the bar. */
const useOverDarkBand = () => {
  const [over, setOver] = useState(false);

  useEffect(() => {
    const band = document.getElementById("more");
    if (!band) return;
    const update = () => {
      const { top, bottom } = band.getBoundingClientRect();
      setOver(top <= 28 && bottom > 28);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return over;
};

export const Navbar = () => {
  const isScrolled = useScrollTop();
  const overDarkBand = useOverDarkBand();

  return (
    <header
      data-over-dark={overDarkBand}
      className={cn(
        "lp-header fixed inset-x-0 top-0 z-50 border-b border-transparent bg-background/80 text-foreground backdrop-blur-md transition-colors duration-200",
        isScrolled && "border-border"
      )}
    >
      <div className="sm:px-6">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-x-5 px-4 sm:px-6">
          <Logo />

          <DesktopNav />

          <div className="ml-auto flex items-center gap-x-2">
            <ThemeToggle className="hidden min-[400px]:flex" />
            {/* /dashboard sends signed-out visitors to the login page. On
                phones Sign in is in the menu instead. A signed-in visitor
                gets Open NotePal in place of both (see SignedInHint). */}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="lp-signed-out hidden bg-background sm:inline-flex"
            >
              <Link href="/dashboard">Sign in</Link>
            </Button>
            <DemoButton
              size="sm"
              className="lp-signed-out min-w-[106px]"
            >
              Try the demo
            </DemoButton>
            <Button
              asChild
              size="sm"
              className="lp-signed-in min-w-[106px]"
            >
              <Link href={DEFAULT_LOGIN_REDIRECT}>
                Open NotePal
                <OpeningApp />
              </Link>
            </Button>
            <MobileNav />
          </div>
        </div>
      </div>
    </header>
  );
};
