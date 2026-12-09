// next imports
import Link from "next/link";

// ui imports
import { Logo } from "@/components/logo";
import { Frame } from "./section";
import { ThemeToggle } from "./theme-toggle";

const linkClass =
  "rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60";

const columns: {
  title: string;
  links: {
    label: string;
    href: string;
    external?: boolean;
    route?: boolean;
    /** The link to the app: "Open NotePal" for a signed-in visitor. */
    account?: boolean;
  }[];
}[] = [
  {
    title: "Product",
    links: [
      { label: "Chat with your notes", href: "#chat" },
      { label: "Editor and Ask AI", href: "#editor" },
      { label: "Flashcards", href: "#flashcards" },
      { label: "Quizzes", href: "#quizzes" },
    ],
  },
  {
    title: "More",
    links: [
      { label: "The details", href: "#more" },
      { label: "How it works", href: "#how-it-works" },
      { label: "Guides", href: "/guides", route: true },
      { label: "API and MCP docs", href: "/docs", route: true },
      { label: "Feature requests", href: "/ideas", route: true },
      { label: "Sign in", href: "/dashboard", route: true, account: true },
    ],
  },
  {
    title: "Built with",
    links: [
      { label: "Next.js", href: "https://nextjs.org", external: true },
      { label: "Firebase", href: "https://firebase.google.com", external: true },
      { label: "OpenAI", href: "https://platform.openai.com", external: true },
      { label: "Tiptap", href: "https://tiptap.dev", external: true },
      { label: "shadcn/ui", href: "https://ui.shadcn.com", external: true },
    ],
  },
];

export const Footer = () => {
  return (
    <footer className="border-t">
      <Frame>
        <div className="grid gap-x-8 gap-y-10 px-6 py-12 sm:grid-cols-3 sm:px-10 sm:py-16 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="sm:col-span-3 lg:col-span-1">
            <Logo />
            <p className="mt-3 max-w-[260px] text-sm text-muted-foreground">
              An AI study notebook with notes, chat, flashcards and quizzes.
            </p>
          </div>

          {columns.map(({ title, links }) => (
            <nav
              key={title}
              aria-label={title}
            >
              <h2 className="text-sm font-medium">{title}</h2>
              <ul className="mt-3 flex flex-col gap-y-2">
                {links.map(({ label, href, external, route, account }) => (
                  <li key={label}>
                    {route ? (
                      // /dashboard sends signed-out visitors to the login page.
                      <Link
                        href={href}
                        className={linkClass}
                      >
                        {account ? (
                          <>
                            <span className="lp-signed-out">{label}</span>
                            <span className="lp-signed-in">Open NotePal</span>
                          </>
                        ) : (
                          label
                        )}
                      </Link>
                    ) : (
                      <a
                        href={href}
                        className={linkClass}
                        {...(external && {
                          target: "_blank",
                          rel: "noreferrer",
                        })}
                      >
                        {label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex items-center justify-between gap-x-4 border-t px-6 py-3 sm:px-10">
          <p className="text-sm text-muted-foreground">
            A portfolio project by Parth Gupta
          </p>
          <ThemeToggle />
        </div>
      </Frame>
    </footer>
  );
};
