import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { VERSION, acknowledgeUpdate, pendingUpdate } from "../lib/version";

const AXES = ["x", "y", "z"] as const;

/**
 * Said once after an update, on the main screen.
 *
 * The version is a vertex, so an update is that vertex moving: the note shows
 * the old coordinates rolling over to the new ones, what the update brought,
 * and stays until it is acknowledged. It rises out of the version mark in the
 * corner, with a line down to the point. It waits for the window to actually
 * be on screen, since Vertex often starts hidden in the tray.
 */
export function UpdateNote() {
  const [update] = useState(pendingUpdate);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  // Show it only once someone is looking.
  useEffect(() => {
    if (!update) return;
    const look = () => {
      if (document.visibilityState === "visible") setOpen(true);
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [update]);

  const dismiss = () => {
    if (closing) return;
    acknowledgeUpdate();
    setClosing(true);
    window.setTimeout(() => setOpen(false), 260);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, closing]);

  if (!update || !open) return null;

  const now = VERSION.split(".");
  const was = update.from ? update.from.split(".") : null;

  return (
    <aside className="unote" data-closing={closing || undefined} role="status" aria-label={`Vertex was updated to version ${VERSION}`}>
      <p className="unote-kicker">
        <span aria-hidden className="unote-pulse" />
        Updated
        {update.from && <span className="unote-from">from {update.from}</span>}
      </p>
      <p className="unote-coords" aria-hidden>
        {AXES.map((ax, i) => {
          const moved = was !== null && (was[i] ?? "0") !== (now[i] ?? "0");
          return (
            <span key={ax} data-moved={moved || undefined}>
              <i data-ax={ax}>{ax}</i>
              <span className="unote-num">
                {moved && <b className="unote-old">{was![i] ?? "0"}</b>}
                <b className="unote-new">{now[i] ?? "0"}</b>
              </span>
            </span>
          );
        })}
      </p>
      <p className="unote-name">Vertex {VERSION}</p>
      {update.lines.length > 0 && (
        <ul className="unote-list">
          {update.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <button type="button" className="unote-ok press" onClick={dismiss}>
        <Check aria-hidden className="size-4" strokeWidth={3} />
        Got it
      </button>
      <span aria-hidden className="unote-stem" />
    </aside>
  );
}
