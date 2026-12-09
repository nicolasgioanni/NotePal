"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { openSettings } from "./sections";
import { SectionTitle, SettingRow } from "./setting-row";

const DOCS = [
  {
    title: "Connect a client",
    description: "Steps for Claude, Cursor, VS Code, Codex and other MCP clients.",
    href: "/docs/mcp/clients",
  },
  {
    title: "Tools and limits",
    description: "What a connected assistant can do with your notes.",
    href: "/docs/mcp/tools",
  },
  {
    title: "API documentation",
    description: "The REST API, for scripts and your own apps.",
    href: "/docs",
  },
];

const link = "text-foreground underline underline-offset-2";

/**
 * Settings > MCP server: the address an MCP client connects to, with a
 * button to copy it, and links to the docs.
 */
export function McpSection() {
  // The dialog is only ever rendered in the browser.
  const url = `${window.location.origin}/api/mcp`;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      toast.error("Couldn't copy. Select the address and copy it yourself.");
    }
  };

  return (
    <div>
      <SectionTitle>MCP server</SectionTitle>
      <p className="pb-4 text-xs leading-relaxed text-muted-foreground">
        Claude, Cursor and other MCP clients can search, read and change your
        notes, decks and quizzes through this server. Give the client the
        address below. It then asks you to sign in to NotePal, or you give it
        an{" "}
        <button
          type="button"
          onClick={() => openSettings("api-keys")}
          className={link}
        >
          API key
        </button>
        . Apps that signed in are listed in{" "}
        <button
          type="button"
          onClick={() => openSettings("apps")}
          className={link}
        >
          Connected apps
        </button>
        .
      </p>
      <p className="pb-1.5 text-sm text-foreground">Server address</p>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 select-all overflow-x-auto whitespace-nowrap rounded-md border bg-background px-2.5 py-1.5 font-mono text-xs leading-5">
          {url}
        </code>
        <Button
          variant="outline"
          size="sm"
          className="h-8 shrink-0 gap-x-1.5"
          onClick={copy}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <SectionTitle className="mt-8">Documentation</SectionTitle>
      {DOCS.map(({ title, description, href }) => (
        <SettingRow
          key={href}
          title={title}
          description={description}
        >
          <Button
            asChild
            variant="outline"
            size="sm"
          >
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              Open
            </a>
          </Button>
        </SettingRow>
      ))}
    </div>
  );
}
