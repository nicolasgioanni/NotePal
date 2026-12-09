"use client";

import { useTheme } from "next-themes";
import { useGettingStarted } from "@/hooks/use-getting-started";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";
import {
  SectionTitle,
  SettingRow,
  SettingSelect,
  SettingSwitch,
} from "./setting-row";

// Fixed colors (not theme tokens): each preview shows its own theme whatever
// the current one is. They match --background/--sidebar in globals.css.
const PREVIEW = {
  light: { page: "#ffffff", side: "#f7f7f5", line: "#d9d9d6", text: "#37352f" },
  dark: { page: "#191919", side: "#202020", line: "#3a3a3a", text: "#d4d4d4" },
};

/** A tiny picture of the app: sidebar on the left, a page on the right. */
const MiniApp = ({ colors }: { colors: (typeof PREVIEW)["light"] }) => (
  <div
    className="flex h-full w-full"
    style={{ background: colors.page }}
  >
    <div
      className="flex w-[30%] flex-col gap-1 p-1.5"
      style={{ background: colors.side }}
    >
      {[70, 90, 55].map((width) => (
        <span
          key={width}
          className="h-1 rounded-full"
          style={{ width: `${width}%`, background: colors.line }}
        />
      ))}
    </div>
    <div className="flex flex-1 flex-col gap-1 p-2">
      <span
        className="mb-0.5 h-1.5 w-1/2 rounded-full"
        style={{ background: colors.text }}
      />
      {[95, 80, 88].map((width) => (
        <span
          key={width}
          className="h-1 rounded-full"
          style={{ width: `${width}%`, background: colors.line }}
        />
      ))}
    </div>
  </div>
);

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

const ThemePicker = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="grid grid-cols-3 gap-3 pb-2"
    >
      {THEMES.map(({ value, label }) => (
        <button
          key={value}
          role="radio"
          aria-checked={theme === value}
          onClick={() => setTheme(value)}
          className="group flex flex-col gap-y-2 text-left outline-none"
        >
          <span
            className={cn(
              "relative block aspect-[16/10] w-full overflow-hidden rounded-lg border transition-shadow group-hover:border-foreground/20 group-focus-visible:ring-2 group-focus-visible:ring-ring/60",
              theme === value && "ring-2 ring-brand"
            )}
          >
            {value === "system" ? (
              // Half light, half dark.
              <>
                <MiniApp colors={PREVIEW.light} />
                <span
                  className="absolute inset-0"
                  style={{ clipPath: "inset(0 0 0 50%)" }}
                >
                  <MiniApp colors={PREVIEW.dark} />
                </span>
              </>
            ) : (
              <MiniApp colors={PREVIEW[value]} />
            )}
          </span>
          <span
            className={cn(
              "text-sm",
              theme === value ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {label}
          </span>
        </button>
      ))}
    </div>
  );
};

/** Settings > Preferences: theme, editor, what opens on start, the sidebar checklist. */
export function PreferencesSection() {
  const { settings } = useSettings();
  const update = useUpdateSettings();
  // On while the card is in the sidebar. For accounts older than the
  // checklist, turning it on is also how they get it in the first place.
  const checklist = useGettingStarted();
  const checklistShown = !!checklist.state && !checklist.state.dismissed;

  return (
    <div>
      <SectionTitle>Appearance</SectionTitle>
      <ThemePicker />
      <p className="pb-8 text-xs text-muted-foreground">
        The theme is saved on this device. System follows your device&apos;s
        light or dark setting.
      </p>

      <SectionTitle>Editor</SectionTitle>
      <SettingRow
        title="Page width"
        description="Full width lets notes use the whole page instead of a centered column."
      >
        <SettingSelect
          label="Page width"
          value={settings.editorWidth}
          onChange={(editorWidth) => update({ editorWidth })}
          options={[
            { value: "normal", label: "Normal" },
            { value: "full", label: "Full width" },
          ]}
        />
      </SettingRow>
      <SettingRow
        title="Font"
        description="The typeface used for the title and text of your notes."
      >
        <SettingSelect
          label="Font"
          value={settings.editorFont}
          onChange={(editorFont) => update({ editorFont })}
          options={[
            { value: "default", label: "Default" },
            { value: "serif", label: "Serif" },
            { value: "mono", label: "Mono" },
          ]}
        />
      </SettingRow>


      <SectionTitle className="mt-8">Startup</SectionTitle>
      <SettingRow
        title="Open on start"
        description="What you see when you open NotePal. The last visited page is remembered per device."
      >
        <SettingSelect
          label="Open on start"
          value={settings.startPage}
          onChange={(startPage) => update({ startPage })}
          options={[
            { value: "home", label: "Home" },
            { value: "last", label: "Last visited page" },
          ]}
        />
      </SettingRow>

      <SectionTitle className="mt-8">Sidebar</SectionTitle>
      <SettingRow
        title="Show getting started checklist"
        description="A list of things to try, at the bottom of the sidebar. It ticks them off as you do them."
      >
        <SettingSwitch
          label="Show getting started checklist"
          checked={checklistShown}
          disabled={checklist.state === undefined}
          onChange={(shown) => checklist.update({ dismissed: !shown })}
        />
      </SettingRow>
    </div>
  );
}
