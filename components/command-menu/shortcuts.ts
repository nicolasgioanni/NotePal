import type { Shortcut } from "./types";

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** "⌥⌘N" on a Mac, "Ctrl+Alt+N" elsewhere. */
export const formatShortcut = ({ key, mod, alt, shift }: Shortcut) => {
  const name = key.toUpperCase();
  return isMac()
    ? `${alt ? "⌥" : ""}${shift ? "⇧" : ""}${mod ? "⌘" : ""}${name}`
    : [mod && "Ctrl", alt && "Alt", shift && "Shift", name]
        .filter(Boolean)
        .join("+");
};

/** The same keys as the settings dialog lists them: ["Mod", "Alt", "N"]. */
export const shortcutKeys = ({ key, mod, alt, shift }: Shortcut) =>
  [mod && "Mod", alt && "Alt", shift && "Shift", key.toUpperCase()].filter(
    (part): part is string => !!part
  );

export const matchesShortcut = (
  event: KeyboardEvent,
  { key, mod = false, alt = false, shift = false }: Shortcut
) => {
  // With Option held, a Mac reports the character it would type ("˜" for
  // N), so letters are matched by their physical key.
  const pressed = /^[a-z]$/.test(key)
    ? event.code === `Key${key.toUpperCase()}`
    : event.key === key;
  // Ctrl+Alt is how AltGr arrives on Windows, where it types characters.
  if (event.getModifierState?.("AltGraph")) return false;
  return (
    pressed &&
    (isMac() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) ===
      mod &&
    event.altKey === alt &&
    event.shiftKey === shift
  );
};
