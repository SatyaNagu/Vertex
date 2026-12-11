/**
 * The keys that show and hide the desktop app from anywhere.
 *
 * They are kept as text the desktop side reads directly: the held keys first,
 * then one key under its keyboard name, joined with "+". "F8", "Ctrl+Shift+KeyV".
 */
import { IS_MAC } from "./env";

/** What a key press means while new keys are being chosen. */
export type Pressed =
  /** Only Ctrl, Alt, Shift or the Windows key so far: these are held, the key is still to come. */
  | { held: string[] }
  /** Keys that can be used. */
  | { keys: string }
  /** Keys that cannot, and why, in a few words. */
  | { refused: string };

const LETTER_OR_DIGIT = /^(Key[A-Z]|Digit\d|Numpad\d)$/;
const FUNCTION_KEY = /^F([1-9]|1\d|2[0-4])$/;
const OTHER_KEYS = new Set([
  "Space",
  "Tab",
  "Backquote",
  "Minus",
  "Equal",
  "BracketLeft",
  "BracketRight",
  "Backslash",
  "Semicolon",
  "Quote",
  "Comma",
  "Period",
  "Slash",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Insert",
  "Delete",
]);

/**
 * Keys that already mean something: in Vertex itself, or in nearly every other
 * program. Taking one of these for Vertex would break it everywhere else.
 */
const SPOKEN_FOR = new Set([
  "Ctrl+Shift+Space",
  "Alt+Digit1",
  "Alt+Digit2",
  "Alt+F4",
  "Alt+Tab",
  ...["A", "C", "F", "N", "P", "R", "S", "T", "V", "W", "X", "Y", "Z"].flatMap((k) => [`Ctrl+Key${k}`, `Super+Key${k}`]),
]);

/** Which of Ctrl, Alt, Shift and the Windows key are down during this key event. */
export function heldKeys(e: KeyboardEvent): string[] {
  return [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Super"].filter(
    (name): name is string => name !== false,
  );
}

/** Read one key press. */
export function pressedKeys(e: KeyboardEvent): Pressed {
  const held = heldKeys(e);
  const code = e.code;
  if (/^(Control|Alt|Shift|Meta|OS)(Left|Right)$/.test(code)) return { held };
  if (!LETTER_OR_DIGIT.test(code) && !FUNCTION_KEY.test(code) && !OTHER_KEYS.has(code)) {
    return { refused: "that key cannot be used" };
  }
  // A key that types something would be taken away from every other program,
  // so it needs Ctrl, Alt or the Windows key with it. F keys work on their own.
  const strong = held.some((name) => name !== "Shift");
  if (!FUNCTION_KEY.test(code) && !strong) {
    return { refused: IS_MAC ? "hold Ctrl, Option or Cmd with it" : "hold Ctrl or Alt with it" };
  }
  const keys = [...held, code].join("+");
  if (SPOKEN_FOR.has(keys)) return { refused: "those keys are already used" };
  return { keys };
}

const NAMES: Record<string, string> = {
  Super: IS_MAC ? "Cmd" : "Win",
  Alt: IS_MAC ? "Option" : "Alt",
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  PageUp: "PgUp",
  PageDown: "PgDn",
  Insert: "Ins",
  Delete: "Del",
};

/** One part of the keys as it is written on a keycap. */
function nameOf(part: string): string {
  if (part in NAMES) return NAMES[part];
  if (/^Key[A-Z]$/.test(part)) return part.slice(3);
  if (/^Digit\d$/.test(part)) return part.slice(5);
  if (/^Numpad\d$/.test(part)) return `Num ${part.slice(6)}`;
  return part;
}

/** The keys as they are written on screen: "Ctrl Shift V". */
export function keysLabel(keys: string | string[]): string {
  return (typeof keys === "string" ? keys.split("+") : keys).map(nameOf).join(" ");
}
