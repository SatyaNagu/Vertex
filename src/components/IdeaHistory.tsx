import { useEffect, useRef, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import type { DoneIdea } from "../lib/store";

interface Props {
  history: DoneIdea[];
  onReopen: (id: string) => void;
  onClear: () => void;
  onClose: () => void;
}

const when = (at: number) => new Date(at).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

/** Every finished idea, newest first, drawn as the tree it was. Any of them can be reopened. */
export function IdeaHistory({ history, onReopen, onClear, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="idea-history-title"
      className="panel absolute inset-y-0 right-0 z-30 flex w-[min(420px,100%)] flex-col border-l border-line bg-night/95 backdrop-blur-md"
    >
      <header className="flex items-center justify-between gap-4 px-6 pb-3 pt-6">
        <div>
          <h2 id="idea-history-title" className="font-display text-[22px] font-semibold">
            Finished ideas
          </h2>
          <p className="text-[13.5px] text-muted">
            {history.length === 0 ? "Ideas you finish are kept here." : `${history.length} finished ${history.length === 1 ? "idea" : "ideas"}`}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close finished ideas"
          onClick={onClose}
          className="press grid size-9 place-items-center rounded-full border border-line text-muted hover:text-text"
        >
          <X aria-hidden className="size-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
        {history.length === 0 ? (
          <p className="mt-6 text-muted">When every feature of an idea is built, finish it and it lands here, with everything it had.</p>
        ) : (
          history.map((idea) => {
            const kids = (parent: string | null) => idea.features.filter((f) => f.parent === parent);
            const branch = (parent: string | null, depth: number): React.ReactNode =>
              kids(parent).map((f) => (
                <li key={f.id}>
                  <span className="flex items-start gap-2 text-[14.5px] leading-snug" style={{ paddingLeft: depth * 16 }}>
                    <Check aria-hidden className="mt-[3px] size-3.5 flex-none" style={{ color: idea.color }} />
                    {f.text || "Untitled feature"}
                  </span>
                  {kids(f.id).length > 0 && <ul className="mt-1.5 flex flex-col gap-1.5">{branch(f.id, depth + 1)}</ul>}
                </li>
              ));
            return (
              <section key={idea.id} className="border-t border-line py-4 first:border-t-0">
                <div className="flex items-start gap-3">
                  <span className="dot mt-[7px]" style={{ background: idea.color }} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[17px] font-semibold leading-tight">{idea.title || "Untitled idea"}</h3>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {when(idea.finishedAt)} · {idea.features.length} {idea.features.length === 1 ? "feature" : "features"}
                      {idea.steps.length > 0 && ` · ${idea.steps.length} ${idea.steps.length === 1 ? "task" : "tasks"}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReopen(idea.id)}
                    title="Bring this idea back to work on it again"
                    className="press flex h-8 flex-none items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-medium hover:border-muted"
                  >
                    <RotateCcw aria-hidden className="size-3.5" />
                    Reopen
                  </button>
                </div>
                <ul className="mt-3 flex flex-col gap-1.5">{branch(null, 0)}</ul>
                {idea.goal !== null && idea.goal.trim() !== "" && (
                  <p className="mt-2.5 text-[13.5px] text-muted">
                    Came together as <span className="text-text">{idea.goal}</span>
                  </p>
                )}
              </section>
            );
          })
        )}
      </div>

      {history.length > 0 && (
        <footer className="flex items-center justify-between gap-4 border-t border-line px-6 py-4">
          <p className="text-[13px] text-muted">{armed ? "This can't be undone." : "Stored on this computer only."}</p>
          <button
            type="button"
            onClick={() => (armed ? onClear() : setArmed(true))}
            className={`press h-9 flex-none rounded-full px-3.5 text-[13.5px] font-semibold ${armed ? "bg-rose text-night" : "border border-line text-text"}`}
          >
            {armed ? "Yes, delete them" : "Delete finished ideas"}
          </button>
        </footer>
      )}
    </aside>
  );
}
