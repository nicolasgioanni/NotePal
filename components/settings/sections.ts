import {
  AppWindow,
  CircleUserRound,
  Database,
  Info,
  KeyRound,
  KeySquare,
  Keyboard,
  Plug,
  SlidersHorizontal,
  Sparkles,
  SquareSlash,
  type LucideIcon,
} from "lucide-react";

// The settings dialog is opened by the URL: `?settings=<section>` on any app
// page. That makes every section a link (shareable, survives a reload) while
// the page underneath stays where it was, as in Notion.

export const SETTINGS_PARAM = "settings";

export type SectionId =
  | "account"
  | "preferences"
  | "ai"
  | "byok"
  | "skills"
  | "api-keys"
  | "apps"
  | "mcp"
  | "data"
  | "shortcuts"
  | "about";

export const SECTION_GROUPS: {
  label: string;
  sections: { id: SectionId; label: string; icon: LucideIcon }[];
}[] = [
  {
    label: "Account",
    sections: [
      { id: "account", label: "My account", icon: CircleUserRound },
      { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
    ],
  },
  {
    label: "AI",
    sections: [
      { id: "ai", label: "NotePal AI", icon: Sparkles },
      { id: "byok", label: "Your own keys", icon: KeySquare },
      { id: "skills", label: "Skills", icon: SquareSlash },
    ],
  },
  {
    label: "Developer",
    sections: [
      { id: "api-keys", label: "API keys", icon: KeyRound },
      { id: "apps", label: "Connected apps", icon: AppWindow },
      { id: "mcp", label: "MCP server", icon: Plug },
    ],
  },
  {
    label: "Workspace",
    sections: [
      { id: "data", label: "Data", icon: Database },
      { id: "shortcuts", label: "Keyboard shortcuts", icon: Keyboard },
      { id: "about", label: "About", icon: Info },
    ],
  },
];

const SECTION_IDS = SECTION_GROUPS.flatMap((group) =>
  group.sections.map((section) => section.id)
);

/** The section a `?settings=` value names; unknown values open the first. */
export const toSection = (value: string | null): SectionId | null => {
  if (value === null) return null;
  return SECTION_IDS.find((id) => id === value) ?? "account";
};

const setParam = (section: SectionId | null) => {
  const params = new URLSearchParams(window.location.search);
  if (section) params.set(SETTINGS_PARAM, section);
  else params.delete(SETTINGS_PARAM);
  const query = params.toString();
  // Next.js picks this up, so useSearchParams() re-renders the dialog.
  window.history.replaceState(
    null,
    "",
    window.location.pathname + (query ? `?${query}` : "")
  );
};

export const openSettings = (section: SectionId = "account") =>
  setParam(section);
export const closeSettings = () => setParam(null);
