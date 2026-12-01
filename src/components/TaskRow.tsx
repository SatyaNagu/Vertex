import { useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { GripVertical, X } from "lucide-react";
import type { Task } from "../lib/store";

interface Props {
  task: Task;
  onToggle: (row: HTMLElement, checkbox: HTMLElement) => void;
  onRename: (title: string) => void;
  onRemove: () => void;
  /** A tour task that is next in line shows what to do. `Backticks` mark keys. */
  note?: string;
  /** A tour task that ticks itself: its ring is dashed. */
  auto?: boolean;
  /** Draw the eye to the ring. */
  beacon?: boolean;
}

/** Text with `keys` in it, the keys drawn as key caps. */
function withKeys(text: string) {
  return text.split("`").map((part, i) => (i % 2 ? <kbd key={i}>{part}</kbd> : part));
}

export function TaskRow({ task, onToggle, onRename, onRemove, note, auto, beacon }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  const drag = useDragControls();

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
    <Reorder.Item
      as="li"
      value={task.id}
      dragListener={false}
      dragControls={drag}
      // Rows change height when a note opens: glide to the new place, never stretch.
      layout="position"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      whileDrag={{ scale: 1.02, backgroundColor: "rgb(43 35 61)" }}
      transition={{
        layout: { type: "spring", duration: 0.42, bounce: 0.1 },
        opacity: { duration: 0.18 },
        scale: { type: "spring", duration: 0.3, bounce: 0 },
      }}
      data-done={task.done}
      data-task={task.id}
      className="row group relative flex items-start gap-3.5 rounded-xl px-2.5 py-[9px]"
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Mark "${task.title}" as done`}
        onClick={(e) => onToggle(e.currentTarget.closest("li")!, e.currentTarget)}
        data-auto={auto || undefined}
        data-beacon={beacon || undefined}
        className="check press mt-[2px] grid flex-none place-items-center"
      >
        <svg className="tick size-3.5" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path
            d="M3.5 8.5l3 3 6-7"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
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
          className="min-w-0 flex-1 rounded-md bg-transparent text-[17px] leading-[1.4] outline-none"
        />
      ) : (
        <div className="min-w-0 flex-1">
        <button
          type="button"
          title="Click to rename"
          onClick={() => {
            cancelled.current = false;
            setDraft(task.title);
            setEditing(true);
          }}
          className={`block w-full cursor-text rounded-md text-left text-[17px] leading-[1.4] transition-colors duration-200 ${
            task.done ? "text-muted/70 line-through decoration-muted/50" : "text-text"
          }`}
        >
          {task.title}
        </button>
        {note && !task.done && <p className="quest-note">{withKeys(note)}</p>}
        </div>
      )}

      {!task.done && (
        <span
          aria-hidden
          title="Drag to reorder"
          onPointerDown={(e) => drag.start(e)}
          className="row-x mt-[1px] grid size-6 flex-none cursor-grab touch-none place-items-center rounded-md text-muted active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </span>
      )}
      <button
        type="button"
        aria-label={`Delete "${task.title}"`}
        onClick={onRemove}
        className="row-x press mt-[1px] grid size-6 flex-none place-items-center rounded-md text-muted hover:text-(--accent)"
      >
        <X aria-hidden className="size-4" />
      </button>
    </Reorder.Item>
  );
}
