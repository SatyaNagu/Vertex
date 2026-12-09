import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { LEVELS, readLevel, type Idea, type Level, type Step } from "../lib/store";
import { LevelMeter } from "./LevelMeter";

interface Props {
  idea: Idea;
  onAdd: (title: string, level: Level) => void;
  onToggle: (task: Step) => void;
  onRename: (task: Step, title: string) => void;
  onRemove: (task: Step) => void;
  onLevel: (task: Step, level: Level) => void;
  /** Every feature is built and every task is done. */
  canFinish: boolean;
  onFinish: () => void;
}

/**
 * An idea's own task list, as a page of its own: one list, for the idea. The
 * box to add a task is at the top, what is still to do is under it with the
 * heaviest first, and what is done is kept below. Beside the list, a ring
 * shows how far along the idea's tasks are.
 */
export function IdeaTasks({ idea, onAdd, onToggle, onRename, onRemove, onLevel, canFinish, onFinish }: Props) {
  const [text, setText] = useState("");
  const [pick, setPick] = useState<Level>(0);
  const [showDone, setShowDone] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const typed = readLevel(text);
  const level: Level = typed.level || pick;

  // Open tasks, the heaviest on top and otherwise in the order they were added.
  const open = idea.steps
    .map((task, at) => ({ task, at }))
    .filter(({ task }) => !task.done)
    .sort((a, b) => (b.task.level ?? 0) - (a.task.level ?? 0) || a.at - b.at)
    .map(({ task }) => task);
  const done = idea.steps.filter((t) => t.done).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const total = idea.steps.length;
  const share = total === 0 ? 0 : done.length / total;
  const built = idea.features.filter((f) => f.done).length;
  const RING = 2 * Math.PI * 52;

  // The page opens ready to type.
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="itasks" style={{ "--idea": idea.color, "--c": idea.color } as React.CSSProperties}>
      <div className="itasks-wrap">
        <section className="itasks-main">
          <header className="itasks-head">
            <p className="itasks-kicker">Tasks for</p>
            <h2>{idea.title || "Untitled idea"}</h2>
          </header>

          <form
            className="itasks-add"
            onSubmit={(e) => {
              e.preventDefault();
              if (!typed.title) return;
              onAdd(typed.title, level);
              setText("");
              setPick(0);
            }}
          >
            <Plus aria-hidden className="size-5 flex-none" style={level ? { color: LEVELS[level].color } : undefined} />
            <input
              ref={inputRef}
              autoComplete="off"
              aria-label={`Add a task for ${idea.title || "this idea"}`}
              placeholder="Add a task for this idea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                setText("");
                setPick(0);
                e.currentTarget.blur();
              }}
            />
            {level > 0 && (
              <span className="level-tag level-tag-show" style={{ color: LEVELS[level].color }}>
                {LEVELS[level].name}
              </span>
            )}
            <LevelMeter
              level={level}
              onPick={(next) => {
                setPick(next);
                if (typed.level) setText(typed.title);
                inputRef.current?.focus();
              }}
            />
            <kbd aria-hidden className="transition-opacity duration-150" style={{ opacity: typed.title ? 1 : 0 }}>
              Enter
            </kbd>
          </form>

          {total === 0 ? (
            <p className="itasks-empty">No tasks for this idea yet. Type one above and press Enter.</p>
          ) : (
            <>
              <p className="itasks-label">
                To do <span>{open.length}</span>
              </p>
              {open.length === 0 ? (
                <p className="itasks-empty">Everything on this list is done.</p>
              ) : (
                <ul className="itasks-list">
                  {open.map((task) => (
                    <Line
                      key={task.id}
                      task={task}
                      onToggle={() => onToggle(task)}
                      onRename={(next) => onRename(task, next)}
                      onRemove={() => onRemove(task)}
                      onLevel={(next) => onLevel(task, next)}
                    />
                  ))}
                </ul>
              )}

              {done.length > 0 && (
                <>
                  <button type="button" className="itasks-label press" aria-expanded={showDone} onClick={() => setShowDone((s) => !s)}>
                    Done <span>{done.length}</span>
                    <ChevronDown aria-hidden className="size-3.5 transition-transform duration-200" style={{ rotate: showDone ? "0deg" : "-90deg" }} />
                  </button>
                  {showDone && (
                    <ul className="itasks-list">
                      {done.map((task) => (
                        <Line
                          key={task.id}
                          task={task}
                          onToggle={() => onToggle(task)}
                          onRename={(next) => onRename(task, next)}
                          onRemove={() => onRemove(task)}
                          onLevel={(next) => onLevel(task, next)}
                        />
                      ))}
                    </ul>
                  )}
                </>
              )}
            </>
          )}
        </section>

        {/* How far along the idea is: its tasks, and its features on the map */}
        <aside className="itasks-side" aria-label="Progress">
          <svg viewBox="0 0 120 120" className="itasks-ring" aria-hidden>
            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="9" className="itasks-ring-track" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              className="itasks-ring-fill"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - share)}
              transform="rotate(-90 60 60)"
            />
            <text x="60" y="58" textAnchor="middle" className="itasks-ring-num">
              {done.length}
              <tspan className="itasks-ring-of">/{total}</tspan>
            </text>
            <text x="60" y="78" textAnchor="middle" className="itasks-ring-cap">
              tasks done
            </text>
          </svg>
          <dl className="itasks-stats">
            <div>
              <dt>To do</dt>
              <dd>{open.length}</dd>
            </div>
            <div>
              <dt>Done</dt>
              <dd>{done.length}</dd>
            </div>
            <div>
              <dt>Features built</dt>
              <dd>
                {built}
                <span>/{idea.features.length}</span>
              </dd>
            </div>
          </dl>
          {/* What the idea is still waiting on, or the button that finishes it */}
          {canFinish ? (
            <button type="button" className="goal-finish itasks-finish press" onClick={onFinish}>
              <Check aria-hidden className="size-4" strokeWidth={3} />
              Finish the idea
            </button>
          ) : idea.features.length > 0 && built === idea.features.length && open.length > 0 ? (
            <p className="itasks-wait">Every feature is built. Finish these tasks and the idea is complete.</p>
          ) : total > 0 && open.length === 0 && built < idea.features.length ? (
            <p className="itasks-wait">
              Tasks are done. {idea.features.length - built} {idea.features.length - built === 1 ? "feature is" : "features are"} still to build on the map.
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

/* ---------- one task ---------- */

interface LineProps {
  task: Step;
  onToggle: () => void;
  onRename: (title: string) => void;
  onRemove: () => void;
  onLevel: (level: Level) => void;
}

function Line({ task, onToggle, onRename, onRemove, onLevel }: LineProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const cancelled = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const level = task.done ? 0 : (task.level ?? 0);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  const commit = () => {
    if (cancelled.current) return;
    const next = draft.trim();
    if (next && next !== task.title) onRename(next);
    setEditing(false);
  };

  return (
    <li className="tline" data-done={task.done} data-level={level} style={level ? ({ "--lv": LEVELS[level].color } as React.CSSProperties) : undefined}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Mark "${task.title}" as done${level ? `. ${LEVELS[level].name}` : ""}`}
        onClick={onToggle}
        className="tline-ring press"
      >
        <Check aria-hidden strokeWidth={3.5} />
      </button>
      {editing ? (
        <input
          ref={inputRef}
          aria-label="Task title"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              cancelled.current = true;
              setEditing(false);
            }
          }}
          className="tline-title min-w-0 flex-1 bg-transparent outline-none"
        />
      ) : (
        <button
          type="button"
          title="Click to rename"
          onClick={() => {
            cancelled.current = false;
            setDraft(task.title);
            setEditing(true);
          }}
          className="tline-title min-w-0 flex-1 cursor-text text-left"
        >
          {task.title}
        </button>
      )}
      {!task.done && <LevelMeter level={level} onPick={onLevel} />}
      <button type="button" aria-label={`Delete "${task.title}"`} title="Delete" onClick={onRemove} className="tline-x press">
        <X aria-hidden className="size-4" />
      </button>
    </li>
  );
}
