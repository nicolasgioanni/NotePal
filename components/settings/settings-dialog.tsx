"use client";

import { useSearchParams } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useCurrentUser } from "@/hooks/use-current-user";
import { AboutSection } from "./about-section";
import { AccountSection, UserAvatar } from "./account-section";
import { AISection } from "./ai-section";
import { ApiSection } from "./api-section";
import { ByokSection } from "./byok-section";
import { ConnectedApps } from "./connected-apps";
import { DataSection } from "./data-section";
import { McpSection } from "./mcp-section";
import { PreferencesSection } from "./preferences-section";
import { ShortcutsSection } from "./shortcuts-section";
import { SkillsSection } from "./skills-section";
import {
  SECTION_GROUPS,
  SETTINGS_PARAM,
  closeSettings,
  openSettings,
  toSection,
  type SectionId,
} from "./sections";

const SECTIONS: Record<SectionId, () => React.ReactNode> = {
  account: AccountSection,
  preferences: PreferencesSection,
  ai: AISection,
  byok: ByokSection,
  skills: SkillsSection,
  "api-keys": ApiSection,
  apps: ConnectedApps,
  mcp: McpSection,
  data: DataSection,
  shortcuts: ShortcutsSection,
  about: AboutSection,
};

/**
 * The settings dialog: sections on the left, the chosen one on the right.
 * On phones it fills the screen and the sections become a row of tabs.
 * Open whenever the URL has `?settings=<section>` (see ./sections.ts).
 */
export function SettingsDialog() {
  const section = toSection(useSearchParams().get(SETTINGS_PARAM));
  const user = useCurrentUser();
  const Section = section ? SECTIONS[section] : null;

  return (
    <Dialog
      open={!!section}
      onOpenChange={(open) => {
        if (!open) closeSettings();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="flex h-dvh max-w-none flex-col gap-0 overflow-hidden rounded-none p-0 md:h-[min(720px,calc(100dvh-80px))] md:w-[min(1080px,calc(100vw-80px))] md:flex-row md:rounded-xl"
      >
        <nav className="flex shrink-0 flex-col border-b bg-sidebar md:w-60 md:overflow-y-auto md:border-b-0 md:border-r md:p-2">
          <DialogTitle className="px-4 pb-1 pt-4 text-base font-semibold md:sr-only">
            Settings
          </DialogTitle>
          <div className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2 md:flex-col md:gap-[15px] md:overflow-visible md:px-0 md:pb-0">
            {SECTION_GROUPS.map((group, index) => (
              <div
                key={group.label}
                // Rows and headings are spaced as in the app sidebar.
                className="flex gap-1 md:flex-col md:gap-[3px]"
              >
                <p className="section-label hidden h-[30px] items-center px-2 md:flex">
                  {group.label}
                </p>
                {index === 0 && (
                  <div className="hidden min-h-[30px] items-center gap-2 px-2 md:flex">
                    <UserAvatar
                      name={user?.name}
                      image={user?.image}
                      className="h-6 w-6 text-xs"
                    />
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-sm font-medium text-foreground">
                        {user?.name}
                      </p>
                      {user?.email && (
                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                {group.sections.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    className="nav-row w-auto shrink-0 whitespace-nowrap md:w-full"
                    data-active={id === section}
                    aria-current={id === section ? "page" : undefined}
                    // Keeps the open section's tab in view on phones.
                    ref={
                      id === section
                        ? (el) => el?.scrollIntoView({ block: "nearest", inline: "nearest" })
                        : undefined
                    }
                    onClick={() => openSettings(id)}
                  >
                    <Icon />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>
        <div
          // A new section starts scrolled to the top.
          key={section}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-[680px] px-5 pb-16 pt-6 md:px-12 md:pt-10">
            {Section && <Section />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
