// Page icons: an item's `icon` field is a single emoji. A missing icon means
// the item shows its default lucide icon. The field is a plain string so a
// custom image can be added later without a migration (e.g. a value such as
// "image:<storage path>"), which is why everything that draws an icon goes
// through <ItemIcon> instead of printing the string.

/** Long enough for any emoji sequence (family, flags, skin tones). */
export const ICON_MAX_LENGTH = 32;

const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** True for exactly one emoji (one grapheme), and nothing else. */
export const isEmojiIcon = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  if (!value || value.length > ICON_MAX_LENGTH || !EMOJI.test(value)) {
    return false;
  }
  let count = 0;
  for (const _ of graphemes.segment(value)) {
    if (++count > 1) return false;
  }
  return true;
};
