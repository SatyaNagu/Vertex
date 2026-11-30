import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import type { Batch } from "../lib/store";

interface Props {
  open: boolean;
  history: Batch[];
  onClose: () => void;
  onClear: () => void;
}

const when = (at: number) =>
  new Date(at).toLocaleString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** Every finished list, newest first. */
export function HistoryPanel({ open, history, onClose, onClear }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setArmed(false);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  if (!open) return null;
  const count = history.reduce((n, b) => n + b.titles.length, 0);

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="history-title"
      className="panel absolute inset-y-0 right-0 z-30 flex w-[min(400px,100%)] flex-col border-l border-line bg-night/95 backdrop-blur-md"
    >
      <header className="flex items-center justify-between gap-4 px-6 pb-3 pt-6">
        <div>
          <h2 id="history-title" className="font-display text-[22px] font-semibold">
            History
          </h2>
          <p className="text-[13.5px] text-muted">
            {count === 0 ? "Finished lists are kept here." : `${count} finished ${count === 1 ? "task" : "tasks"}`}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close history"
          onClick={onClose}
          className="press grid size-9 place-items-center rounded-full border border-line text-muted hover:text-text"
        >
          <X aria-hidden className="size-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
        {history.length === 0 ? (
          <p className="mt-6 text-muted">
            When you finish a list it clears itself and lands here, so the page is ready for the next one.
          </p>
        ) : (
          history.map((batch) => (
            <section key={batch.id} className="border-t border-line py-4 first:border-t-0">
              <h3 className="text-[13.5px] font-medium text-muted">{when(batch.at)}</h3>
              <ul className="mt-2 flex flex-col gap-1.5">
                {batch.titles.map((title, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[15.5px] leading-snug">
                    <Check aria-hidden className="mt-[3px] size-4 flex-none text-(--accent)" />
                    {title}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      {history.length > 0 && (
        <footer className="flex items-center justify-between gap-4 border-t border-line px-6 py-4">
          <p className="text-[13px] text-muted">{armed ? "This can't be undone." : "Stored on this computer only."}</p>
          <button
            type="button"
            onClick={() => (armed ? onClear() : setArmed(true))}
            className={`press h-9 flex-none rounded-full px-3.5 text-[13.5px] font-semibold ${
              armed ? "bg-rose text-night" : "border border-line text-text"
            }`}
          >
            {armed ? "Yes, delete history" : "Delete history"}
          </button>
        </footer>
      )}
    </aside>
  );
}
