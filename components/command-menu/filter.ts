import { defaultFilter } from "cmdk";

/** Values of command rows start with this; the rest is the label. */
export const COMMAND = ">";
/** The "Ask NotePal: ..." row. */
export const ASK = `${COMMAND}ask`;

/** After COMMAND in the value of a row that deletes something. */
const DESTRUCTIVE = "!";

export const commandValue = (label: string, destructive = false) =>
  `${COMMAND}${destructive ? DESTRUCTIVE : ""}${label}`;

/**
 * Scores a row against what's typed (0 hides it). cmdk's own scoring gives
 * about 0.9 and up when the text starts a word of the row, and under 0.2
 * for letters scattered through it.
 */
export const commandFilter: typeof defaultFilter = (value, search, keywords) => {
  // Above loose matches and below real ones, so asking NotePal comes first
  // exactly when nothing matches well.
  if (value === ASK) return 0.5;
  const isCommand = value.startsWith(COMMAND);
  const isDestructive = value.startsWith(COMMAND + DESTRUCTIVE);
  const score = defaultFilter(
    isCommand ? value.slice(isDestructive ? 2 : 1) : value,
    search,
    keywords
  );
  // Too loose to be what was meant.
  if (score < 0.15) return 0;
  if (!isCommand) return score;
  // A note, deck, quiz or chat goes above a command that matches as well,
  // and "Go to Trash" above "Move to trash", so Enter on "trash" is safe.
  return score * (isDestructive ? 0.75 : 0.85);
};
