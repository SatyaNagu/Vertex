/** The running version, and whether this computer has just been updated to it. */
export const VERSION = __APP_VERSION__;

const SEEN_KEY = "vertex:seen-version";

/** What each version brought, newest first: the lines an update note shows. Keep them short. */
const NEWS: { version: string; lines: string[] }[] = [
  {
    version: "1.3.0",
    lines: [
      "An empty list plays: a stand-in list finishes itself and builds the object",
      "Vertex asks less of a slower computer, by itself",
      "An update says so once, here, and then stays quiet",
    ],
  },
  {
    version: "1.2.0",
    lines: [
      "Three bars on every task set how much it matters",
      "Every idea has a task list of its own",
      "A final feature, where every branch of an idea meets",
    ],
  },
];

/** Compares two versions number by number: below zero when `a` is the older one. */
function compare(a: string, b: string): number {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

export interface Update {
  /** The version this computer ran before, when it is known. */
  from: string | null;
  /** What is new since then, newest first. */
  lines: string[];
}

// Worked out once, as the app starts. A computer that has data but no note of
// a version was on one from before versions were noted. A first install has
// nothing to be told: it is noted as seen at once.
const PENDING: Update | null = (() => {
  try {
    const seen = localStorage.getItem(SEEN_KEY);
    if (seen === VERSION) return null;
    const hadData = localStorage.getItem("vertex:v1") !== null;
    if (seen === null && !hadData) {
      localStorage.setItem(SEEN_KEY, VERSION);
      return null;
    }
    const lines = NEWS.filter((n) => compare(n.version, VERSION) <= 0 && (seen === null || compare(n.version, seen) > 0))
      .flatMap((n) => n.lines)
      .slice(0, 4);
    return { from: seen, lines };
  } catch {
    return null;
  }
})();

let acknowledged = false;

/** The update to tell the user about, or null: none, or already acknowledged. */
export function pendingUpdate(): Update | null {
  return acknowledged ? null : PENDING;
}

/** The user has seen the note: it never shows again for this version. */
export function acknowledgeUpdate() {
  acknowledged = true;
  try {
    localStorage.setItem(SEEN_KEY, VERSION);
  } catch {
    // Nothing to do: the note will show once more on the next start.
  }
}
