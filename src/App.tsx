import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, Reorder } from "motion/react";
import { History, Lightbulb, ListChecks, Plus } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { IN_DESKTOP_APP, IS_MAC } from "./lib/env";
import { ordered, otherObject, useStore, useToday, type Task } from "./lib/store";
import { questIsAuto, questNote, type Quest } from "./lib/tour";
import { flyShards } from "./lib/shards";
import {
  audioState,
  playAdd,
  playComplete,
  playCue,
  playFull,
  playLand,
  setAmbient,
  setMuted,
  unlockAudio,
} from "./lib/sound";
import { OBJECTS } from "./three/objects";
import { Board } from "./components/Board";
import { HistoryPanel } from "./components/HistoryPanel";
import { ObjectMenu } from "./components/ObjectMenu";
import { TaskRow } from "./components/TaskRow";
import { Toast, type ToastData } from "./components/Toast";
import { Viewport, type ViewportHandle } from "./components/Viewport";

/** How long a finished list stays on screen, with the object doing its thing, before it clears. */
const CELEBRATE_MS = 10_000;

export default function App() {
  const [state, dispatch] = useStore();
  const today = useToday();
  const [title, setTitle] = useState("");
  const [toast, setToast] = useState<ToastData | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const viewRef = useRef<ViewportHandle>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const tasks = useMemo(() => ordered(state.tasks), [state.tasks]);
  const ids = useMemo(() => tasks.map((t) => t.id), [tasks]);
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const progress = total === 0 ? 0 : done / total;
  const allDone = total > 0 && done === total;
  const dismissToast = useCallback(() => setToast(null), []);

  // The tour is a list of tasks that each ask you to try one thing. The next one
  // still to try shows how, and the control it is about draws the eye.
  const next = tasks.find((t) => t.quest && !t.done);
  const pointer = next?.quest ?? null;
  // Called when one of those things has just been done: its task ticks itself,
  // a moment later so the thing itself is seen first.
  const questRef = useRef<(name: Quest) => void>(() => {});
  const tried = useCallback((name: Quest, after = 500) => {
    window.setTimeout(() => questRef.current(name), after);
  }, []);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const object = OBJECTS.find((o) => o.id === state.objectId) ?? OBJECTS[0];
  const mode = state.mode;
  // The task list takes the colour of its object; the ideas board has its own.
  const accent = mode === "ideas" ? "#b4a5ff" : `#${object.color.toString(16).padStart(6, "0")}`;
  // Before paint, so nothing is ever drawn in the wrong colour first.
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--accent", accent);
  }, [accent]);

  useEffect(() => setMuted(state.muted), [state.muted]);

  // The desktop shell does the hiding, so it has to know the Smart hide setting.
  useEffect(() => {
    if (IN_DESKTOP_APP) void invoke("set_smart_hide", { enabled: state.smartHide }).catch(() => {});
  }, [state.smartHide]);

  // While the window is hidden the 3D scene is taken down completely, so the app
  // costs next to nothing in the tray. It is rebuilt the moment the window shows.
  const [awake, setAwake] = useState(() => !document.hidden);
  useEffect(() => {
    const sync = () => setAwake(!document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  // Some hosts make a page visible again without announcing it. While asleep,
  // look once a second so the scene can never stay switched off on a visible page.
  useEffect(() => {
    if (awake) return;
    const id = window.setInterval(() => !document.hidden && setAwake(true), 1000);
    return () => window.clearInterval(id);
  }, [awake]);
  // Tour: the window went away and came back.
  const everAwake = useRef(false);
  const wentAway = useRef(false);
  useEffect(() => {
    if (!awake) {
      if (everAwake.current) wentAway.current = true;
      return;
    }
    everAwake.current = true;
    if (!wentAway.current) return;
    wentAway.current = false;
    tried("hide", 900);
  }, [awake, tried]);
  // Tour: been to Ideas and come back.
  const lastMode = useRef(mode);
  useEffect(() => {
    if (lastMode.current === "ideas" && mode === "tasks") tried("ideas", 900);
    lastMode.current = mode;
  }, [mode, tried]);

  // Browsers only start audio from a click or key press, so wake it on the first one.
  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    if (import.meta.env.DEV) (window as unknown as { audioState: typeof audioState }).audioState = audioState;
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      setAmbient(null);
    };
  }, []);

  // Tasks finished on an earlier day move to History, so each day starts clean.
  useEffect(() => {
    dispatch({ type: "sweep", today });
  }, [today, dispatch]);

  /** The finished list moves to History and the page clears for the next one. */
  const held = useRef(false);
  const finishList = () => {
    const before = { tasks: state.tasks, history: state.history, objectId: state.objectId };
    const wasTour = state.tasks.some((t) => t.quest === "finish" && t.done);
    dispatch({ type: "archiveDone" });
    if (state.smart) dispatch({ type: "setObject", id: otherObject(state.objectId) });
    setToast({
      id: Date.now(),
      message: wasTour
        ? "That was the tour. The list is in History now, behind the clock."
        : "List finished and saved to History",
      actionLabel: "Undo",
      onAction: () => {
        held.current = true; // brought back on purpose: leave it until something changes
        dispatch({ type: "rewind", ...before });
      },
    });
  };
  const finishRef = useRef(finishList);
  finishRef.current = finishList;

  // Everything done: let the object have its moment, then clear.
  useEffect(() => {
    if (!allDone) {
      held.current = false;
      return;
    }
    if (held.current) return;
    const id = window.setTimeout(() => finishRef.current(), CELEBRATE_MS);
    return () => window.clearTimeout(id);
  }, [allDone]);

  // N or / jumps to the input, M turns the sound on and off, arrows step into the list.
  // Ctrl+Shift+Space hides or shows the on-screen controls, from anywhere in the window.
  const muted = state.muted;
  const controls = state.controls;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === "Space") {
        e.preventDefault();
        dispatch({ type: "setControls", controls: !controls });
        if (!controls) {
          setToast(null); // the "controls hidden" message has done its job
          tried("controls", 450);
        }
        if (controls) {
          setHistoryOpen(false);
          setToast({ id: Date.now(), message: "Controls hidden. Ctrl+Shift+Space brings them back." });
        }
        return;
      }
      // Alt+1 and Alt+2 switch workspace even while you are typing.
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === "Digit1" || e.code === "Digit2")) {
        e.preventDefault();
        dispatch({ type: "setMode", mode: e.code === "Digit1" ? "tasks" : "ideas" });
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (e.key === "1" || e.key === "2") {
        dispatch({ type: "setMode", mode: e.key === "1" ? "tasks" : "ideas" });
      } else if (mode === "tasks" && (e.key === "n" || e.key === "N" || e.key === "/")) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "m" || e.key === "M") {
        dispatch({ type: "mute", muted: !muted });
        if (muted) tried("sound", 400);
        setToast({ id: Date.now(), message: muted ? "Sound on" : "Sound off" });
      } else if (mode === "tasks" && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        // Nothing selected yet: start from the top (or the bottom, going up).
        if (el?.closest('li, [role="menu"], [role="dialog"]')) return;
        const boxes = document.querySelectorAll<HTMLElement>('.tasklist [role="checkbox"]');
        const first = e.key === "ArrowDown" ? boxes[0] : boxes[boxes.length - 1];
        if (!first) return;
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [muted, controls, mode, dispatch, tried]);

  const toggle = (task: Task, row: HTMLElement | null, checkbox: HTMLElement | null) => {
    dispatch({ type: "toggle", id: task.id });
    if (task.done) return;
    playComplete();

    // The finished task breaks into shards that fly into the object.
    const fills = done + 1 === total;
    const land = () => {
      viewRef.current?.kick();
      if (fills) playFull();
      else playLand(done);
    };
    const view = viewportRef.current?.getBoundingClientRect();
    if (!view || !row || !checkbox || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      land();
      return;
    }
    flyShards(row, checkbox, { x: view.left + view.width / 2, y: view.top + view.height * 0.47 }, land);
  };

  // A tour task ticks itself exactly as if its ring had been clicked.
  questRef.current = (name) => {
    const task = state.tasks.find((t) => t.quest === name && !t.done);
    if (!task) return;
    const row = document.querySelector<HTMLElement>(`li[data-task="${task.id}"]`);
    toggle(task, row, row?.querySelector<HTMLElement>('[role="checkbox"]') ?? null);
  };

  const remove = (task: Task) => {
    const index = state.tasks.findIndex((t) => t.id === task.id);
    dispatch({ type: "remove", id: task.id });
    setToast({
      id: Date.now(),
      message: "Task deleted",
      actionLabel: "Undo",
      onAction: () => dispatch({ type: "restore", task, index }),
    });
  };

  const clearDone = () => {
    const before = { tasks: state.tasks, history: state.history, objectId: state.objectId };
    dispatch({ type: "archiveDone" });
    setToast({
      id: Date.now(),
      message: `Moved ${done} finished to History`,
      actionLabel: "Undo",
      onAction: () => dispatch({ type: "rewind", ...before }),
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    // Starting a new list straight after finishing one: clear the old one now.
    if (allDone) finishList();
    dispatch({ type: "add", title });
    setTitle("");
    playAdd();
    tried("add", 650);
  };

  // Arrow keys walk the list, Space ticks a task (it is a checkbox), Delete removes it.
  const onListKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const from = e.target as HTMLElement;
    if (from.tagName === "INPUT") return;
    const row = from.closest("li");
    if (!row) return;
    const rows = Array.from(e.currentTarget.querySelectorAll("li"));
    const i = rows.indexOf(row);
    const focusRow = (j: number) => rows[j]?.querySelector<HTMLElement>('[role="checkbox"]')?.focus();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusRow(Math.min(rows.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (i === 0) inputRef.current?.focus();
      else focusRow(i - 1);
    } else if ((e.key === "Delete" || (IS_MAC && e.key === "Backspace")) && tasks[i]) {
      e.preventDefault();
      remove(tasks[i]);
      focusRow(i + 1 < rows.length ? i + 1 : i - 1);
    }
  };

  const now = new Date();
  const weekday = now.toLocaleDateString(undefined, { weekday: "long" });
  const date = now.toLocaleDateString(undefined, { month: "long", day: "numeric" });

  return (
    <div className="relative h-dvh overflow-hidden bg-night" data-day={today}>
      {mode === "ideas" && (
        <Board ideas={state.ideas} ideaId={state.ideaId} controls={controls} dispatch={dispatch} onToast={setToast} />
      )}

      {mode === "tasks" && (
        <>
      {/* The viewport: the object, its floor, and the light it throws */}
      <div
        ref={viewportRef}
        className="absolute inset-x-0 top-0 h-[44dvh] md:inset-y-0 md:left-[32%] md:h-auto"
      >
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(58% 52% at 50% 46%, rgb(180 165 255 / 0.08), transparent 100%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            opacity: progress,
            background:
              "radial-gradient(42% 44% at 50% 47%, color-mix(in srgb, var(--accent) 20%, transparent), transparent 100%)",
          }}
        />
        {awake && (
          <Viewport ref={viewRef} objectId={object.id} progress={progress} onCue={playCue} onFull={setAmbient} />
        )}

        {controls && (
          <div className="absolute right-5 top-5 z-20 flex items-center gap-2 sm:right-7 sm:top-6">
            <button
              type="button"
              aria-label="History"
              title="History"
              onClick={() => setHistoryOpen(true)}
              className="press grid size-10 place-items-center rounded-full border border-line bg-night/70 text-muted backdrop-blur-sm hover:border-muted hover:text-text"
            >
              <History aria-hidden className="size-[18px]" />
            </button>
            <ObjectMenu
              objectId={object.id}
              smart={state.smart}
              onPick={(id) => {
                if (id !== object.id) tried("object", 450);
                dispatch({ type: "setObject", id });
              }}
              beacon={pointer === "object"}
              onTour={() => {
                dispatch({ type: "startTour" });
                setToast({ id: Date.now(), message: "The tour is back at the top of your list" });
              }}
              onSmart={(smart) => dispatch({ type: "setSmart", smart })}
              smartHide={IN_DESKTOP_APP ? state.smartHide : undefined}
              onSmartHide={
                IN_DESKTOP_APP ? (smartHide) => dispatch({ type: "setSmartHide", smartHide }) : undefined
              }
            />
          </div>
        )}
      </div>
      <div aria-hidden className="scrim pointer-events-none absolute inset-0" />

      <main className="pointer-events-none relative z-10 flex h-full flex-col px-5 pt-[37dvh] md:w-[min(540px,50%)] md:px-0 md:pl-14 md:pt-0 [&>*]:pointer-events-auto">
        <header className="md:pt-14">
          <h1 className="font-display text-[clamp(46px,6.4vw,76px)] font-bold leading-[0.95] tracking-[-0.03em]">
            {weekday}
          </h1>
          <p className="mt-2.5 text-[17px] text-muted">{date}</p>
        </header>

        <form
          onSubmit={submit}
          className="mt-7 flex items-center gap-3 border-b border-line pb-3 transition-colors duration-150 has-[input:focus-visible]:border-vertex md:mt-9"
        >
          <span data-beacon={pointer === "add" || undefined} className="grid flex-none place-items-center rounded-full">
            <Plus aria-hidden className="size-5 text-muted" />
          </span>
          <label htmlFor="new-task" className="sr-only">
            Add a task
          </label>
          <input
            id="new-task"
            ref={inputRef}
            type="text"
            autoFocus
            autoComplete="off"
            placeholder="Add a task"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setTitle("");
                e.currentTarget.blur();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                document.querySelector<HTMLElement>('.tasklist [role="checkbox"]')?.focus();
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-muted"
          />
          <kbd
            aria-hidden
            className="transition-opacity duration-150"
            style={{ opacity: title.trim() ? 1 : 0 }}
          >
            Enter
          </kbd>
        </form>

        <div
          onKeyDown={onListKey}
          className="tasklist -mx-2.5 mt-3 min-h-0 flex-1 overflow-y-auto px-2.5 pb-10 pt-1"
        >
          {total === 0 ? (
            <p className="px-2.5 py-2 text-[17px] text-muted">
              Nothing on the list. Type a task and press Enter.
            </p>
          ) : (
            <Reorder.Group
              as="ul"
              axis="y"
              values={ids}
              onReorder={(next) => dispatch({ type: "reorder", ids: next as string[] })}
              className="relative -mx-2.5"
            >
              <AnimatePresence initial={false}>
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={(row, checkbox) => toggle(task, row, checkbox)}
                    onRename={(next) => dispatch({ type: "rename", id: task.id, title: next })}
                    onRemove={() => remove(task)}
                    note={task.quest && next?.id === task.id ? questNote(task.quest) : undefined}
                    auto={task.quest ? questIsAuto(task.quest) : false}
                    beacon={next?.id === task.id && !!task.quest && !questIsAuto(task.quest)}
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          )}
          {done > 0 && !allDone && (
            <button
              type="button"
              onClick={clearDone}
              className="press mt-3 rounded-md px-0 py-1 text-[14px] font-medium text-muted hover:text-text"
            >
              Move {done} finished to History
            </button>
          )}
          {allDone && <p className="mt-3 py-1 text-[14px] text-muted">All done. This list clears itself in a moment.</p>}
        </div>

        {controls && (
          <footer className="hidden flex-wrap gap-x-5 gap-y-2 pb-6 pt-2 text-[12.5px] text-muted md:flex">
            {[
              ["N", "new task"],
              ["↑ ↓", "move"],
              ["Space", "done"],
              ["Del", "remove"],
              ["M", state.muted ? "sound on" : "sound off"],
              ["Alt 2", "ideas"],
              ["Ctrl Shift Space", "hide these"],
              // Only the desktop app has the system-wide key.
              ...(IN_DESKTOP_APP ? [["F8", "show / hide app"]] : []),
            ].map(([key, label]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <kbd>{key}</kbd>
                {label}
              </span>
            ))}
          </footer>
        )}
      </main>
        </>
      )}

      {controls && (
        <div
          role="tablist"
          aria-label="Workspace"
          data-mode={mode}
          className="mode-switch absolute left-5 top-5 z-30 sm:top-6 md:left-1/2 md:-translate-x-1/2"
        >
          <span aria-hidden className="mode-thumb" />
          <button
            type="button"
            role="tab"
            aria-selected={mode === "tasks"}
            onClick={() => dispatch({ type: "setMode", mode: "tasks" })}
          >
            <ListChecks aria-hidden className="size-4" />
            Tasks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "ideas"}
            data-beacon={(mode === "tasks" && pointer === "ideas") || undefined}
            onClick={() => dispatch({ type: "setMode", mode: "ideas" })}
          >
            <Lightbulb aria-hidden className="size-4" />
            Ideas
          </button>
        </div>
      )}

      <HistoryPanel
        open={historyOpen}
        history={state.history}
        onClose={closeHistory}
        onClear={() => dispatch({ type: "clearHistory" })}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
