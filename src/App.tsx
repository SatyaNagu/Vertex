import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, Reorder } from "motion/react";
import { History, Lightbulb, ListChecks, Plus } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { IN_DESKTOP_APP, IS_MAC } from "./lib/env";
import { LEVELS, ordered, otherObject, readLevel, useStore, useToday, weightOf, type Level, type Task } from "./lib/store";
import { flyShards } from "./lib/shards";
import { useDemo, type Ghost } from "./lib/demo";
import { watchPace } from "./lib/pace";
import { keysLabel } from "./lib/hotkey";
import {
  audioState,
  playAdd,
  playComplete,
  playCue,
  playFull,
  playLand,
  playLevel,
  setAmbient,
  setMuted,
  unlockAudio,
} from "./lib/sound";
import { OBJECTS } from "./three/objects";
import { Board } from "./components/Board";
import { GhostList } from "./components/GhostList";
import { HistoryPanel } from "./components/HistoryPanel";
import { HotKey } from "./components/HotKey";
import { LevelMeter } from "./components/LevelMeter";
import { LevelRing } from "./components/LevelRing";
import { ObjectMenu } from "./components/ObjectMenu";
import { TaskRow } from "./components/TaskRow";
import { Toast, type ToastData } from "./components/Toast";
import { UpdateNote } from "./components/UpdateNote";
import { VersionMark } from "./components/VersionMark";
import { Viewport, type ViewportHandle } from "./components/Viewport";

/** How long a finished list stays on screen, with the object doing its thing, before it clears. */
const CELEBRATE_MS = 10_000;

export default function App() {
  const [state, dispatch] = useStore();
  const today = useToday();
  const [title, setTitle] = useState("");
  const [toast, setToast] = useState<ToastData | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  /** How much the task being typed matters, when set from the bars beside the box. */
  const [pick, setPick] = useState<Level>(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const viewRef = useRef<ViewportHandle>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const tasks = useMemo(() => ordered(state.tasks), [state.tasks]);
  const ids = useMemo(() => tasks.map((t) => t.id), [tasks]);
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  // The object fills by weight: finishing a heavy task moves it further.
  const weight = tasks.reduce((sum, t) => sum + weightOf(t), 0);
  const progress = weight === 0 ? 0 : tasks.reduce((sum, t) => sum + (t.done ? weightOf(t) : 0), 0) / weight;
  // What is being typed, read for its exclamation marks. Marks in the text win over the bars.
  const typed = readLevel(title);
  const newLevel: Level = typed.level || pick;
  const allDone = total > 0 && done === total;
  const dismissToast = useCallback(() => setToast(null), []);

  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const mode = state.mode;
  // While the window is hidden the 3D scene is taken down completely, so the app
  // costs next to nothing in the tray. It is rebuilt the moment the window shows.
  const [awake, setAwake] = useState(() => !document.hidden);

  // An empty list is not an empty screen: a stand-in list gets finished by itself
  // and fills the object, until something is typed. None of it is saved. Leaving the
  // screen only holds it where it is, so coming back carries on from there.
  const emptyList = total === 0;
  const demoOn = mode === "tasks" && emptyList && title === "" && awake && !historyOpen;
  const demoLive = useRef(false);
  demoLive.current = demoOn;
  const ghostTick = (ghost: Ghost) => {
    const row = document.querySelector<HTMLElement>(`[data-ghost="${ghost.id}"]`);
    const check = row?.querySelector<HTMLElement>(".check");
    const view = viewportRef.current?.getBoundingClientRect();
    if (!row || !check || !view) return;
    flyShards(
      row,
      check,
      { x: view.left + view.width / 2, y: view.top + view.height * 0.47 },
      () => demoLive.current && viewRef.current?.kick(),
      9 + ghost.level * 4,
    );
  };
  const demo = useDemo(demoOn, emptyList, state.objectId, ghostTick);
  // The moment it stops, anything of it still in the air goes too.
  useEffect(() => {
    if (!demoOn) document.querySelectorAll(".shard").forEach((shard) => shard.remove());
  }, [demoOn]);
  // Every run shows another shape. With Smart choice on, the one on screen is the one the
  // next list fills; with it off, the object picked by hand comes back as soon as typing starts.
  const borrowed = emptyList && (state.smart || title === "");
  const object = OBJECTS.find((o) => o.id === (borrowed ? demo.objectId : state.objectId)) ?? OBJECTS[0];
  /** How full the object on screen is: the real list's progress, or the stand-in list's. */
  const fill = emptyList ? (title === "" ? demo.progress : 0) : progress;
  // The task list takes the colour of its object; the ideas board has its own.
  const accent = mode === "ideas" ? "#b4a5ff" : `#${object.color.toString(16).padStart(6, "0")}`;
  // Before paint, so nothing is ever drawn in the wrong colour first.
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--accent", accent);
  }, [accent]);

  useEffect(() => setMuted(state.muted), [state.muted]);
  // A computer that cannot keep up is asked for less, by itself.
  useEffect(() => watchPace(), []);

  // The desktop shell does the hiding, so it has to know the Smart hide setting.
  useEffect(() => {
    if (IN_DESKTOP_APP) void invoke("set_smart_hide", { enabled: state.smartHide }).catch(() => {});
  }, [state.smartHide]);

  // The keys that show and hide the app from anywhere are the desktop side's to
  // take. Another program may have them already: then they are shown as dead.
  const [hotkeyDead, setHotkeyDead] = useState(false);
  const takeHotkey = useCallback(
    (keys: string) => invoke<void>("set_hotkey", { keys, label: keys === "" ? "" : keysLabel(keys) }),
    [],
  );
  const holdHotkey = useCallback(
    (keys: string) =>
      takeHotkey(keys).then(
        () => setHotkeyDead(false),
        () => setHotkeyDead(true),
      ),
    [takeHotkey],
  );
  useEffect(() => {
    if (IN_DESKTOP_APP) void holdHotkey(state.hotkey);
  }, [state.hotkey, holdHotkey]);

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
    dispatch({ type: "archiveDone" });
    if (state.smart) dispatch({ type: "setObject", id: otherObject(state.objectId) });
    setToast({
      id: Date.now(),
      message: "List finished and saved to History",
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
        if (!controls) setToast(null); // the "controls hidden" message has done its job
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
  }, [muted, controls, mode, dispatch]);

  const toggle = (task: Task, row: HTMLElement, checkbox: HTMLElement) => {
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
    if (!view || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      land();
      return;
    }
    flyShards(row, checkbox, { x: view.left + view.width / 2, y: view.top + view.height * 0.47 }, land, 9 + (task.level ?? 0) * 4);
  };

  const setLevel = (task: Task, level: Level) => {
    if ((task.level ?? 0) === level) return;
    dispatch({ type: "setLevel", id: task.id, level });
    playLevel(level);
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

  // The rows are drawn again only when a task changes, not for every letter typed in the
  // box above them. They reach what a row can do through this, which is always the latest.
  const rowActs = useRef({ toggle, setLevel, remove });
  rowActs.current = { toggle, setLevel, remove };
  const list = useMemo(
    () => (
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
              onToggle={(row, checkbox) => rowActs.current.toggle(task, row, checkbox)}
              onRename={(next) => dispatch({ type: "rename", id: task.id, title: next })}
              onRemove={() => rowActs.current.remove(task)}
              onLevel={(level) => rowActs.current.setLevel(task, level)}
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>
    ),
    [tasks, ids, dispatch],
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.title) return;
    // Starting a new list straight after finishing one: clear the old one now.
    if (allDone) finishList();
    // The object the empty screen was showing is the one this list fills.
    if (emptyList && state.smart && demo.objectId !== state.objectId) dispatch({ type: "setObject", id: demo.objectId });
    dispatch({ type: "add", title: typed.title, level: newLevel });
    setTitle("");
    setPick(0);
    playAdd();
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
    } else if (e.key === "!" && tasks[i] && !tasks[i].done) {
      // Each press makes the task matter more, and wraps back to normal.
      e.preventDefault();
      setLevel(tasks[i], ((((tasks[i].level ?? 0) + 1) % 4) as Level));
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
        <Board
          ideas={state.ideas}
          ideaId={state.ideaId}
          controls={controls}
          ideaHistory={state.ideaHistory}
          dispatch={dispatch}
          onToast={setToast}
        />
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
            opacity: fill,
            background:
              "radial-gradient(42% 44% at 50% 47%, color-mix(in srgb, var(--accent) 20%, transparent), transparent 100%)",
          }}
        />
        {awake && (
          <Viewport
            ref={viewRef}
            objectId={object.id}
            progress={fill}
            // The stand-in list makes no sound: nothing here was asked for.
            onCue={(name) => !emptyList && playCue(name)}
            onFull={(id) => setAmbient(emptyList ? null : id)}
          />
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
                dispatch({ type: "setObject", id });
                demo.show(id);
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
          {/* Exclamation marks in what you type set how much the task matters: the plus shows it as you go */}
          <span className="relative grid size-5 flex-none place-items-center" data-level={newLevel}>
            <Plus aria-hidden className="size-5 text-muted transition-colors duration-150" style={newLevel ? { color: LEVELS[newLevel].color } : undefined} />
            <LevelRing level={newLevel} className="absolute -inset-[9px] size-[38px]" />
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
                setPick(0);
                e.currentTarget.blur();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                document.querySelector<HTMLElement>('.tasklist [role="checkbox"]')?.focus();
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-muted"
          />
          {newLevel > 0 && (
            <span className="level-tag level-tag-show" style={{ color: LEVELS[newLevel].color }}>
              {LEVELS[newLevel].name}
            </span>
          )}
          {/* Set how much it matters before it is added: the same bars every task carries */}
          <LevelMeter
            level={newLevel}
            onPick={(level) => {
              setPick(level);
              // The bars replace any marks already typed.
              if (typed.level) setTitle(typed.title);
              if (level) playLevel(level);
              inputRef.current?.focus();
            }}
          />
          <kbd
            aria-hidden
            className="transition-opacity duration-150"
            style={{ opacity: typed.title ? 1 : 0 }}
          >
            Enter
          </kbd>
        </form>

        <div
          onKeyDown={onListKey}
          className="tasklist -mx-2.5 mt-3 min-h-0 flex-1 overflow-y-auto px-2.5 pb-10 pt-1"
        >
          {emptyList ? (
            <GhostList
              ghosts={demo.ghosts}
              objectName={object.name.toLowerCase()}
              quiet={title !== ""}
              onPress={() => inputRef.current?.focus()}
            />
          ) : (
            list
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
              ["!", "matters more"],
              ["M", state.muted ? "sound on" : "sound off"],
              ["Alt 2", "ideas"],
              ["Ctrl Shift Space", "hide these"],
            ].map(([key, label]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <kbd>{key}</kbd>
                {label}
              </span>
            ))}
            {/* Only the desktop app has keys that work from anywhere. */}
            {IN_DESKTOP_APP && (
              <HotKey
                keys={state.hotkey}
                dead={hotkeyDead}
                onListen={(listening) => void (listening ? takeHotkey("").catch(() => {}) : holdHotkey(state.hotkey))}
                onPick={async (keys) => {
                  await takeHotkey(keys);
                  setHotkeyDead(false);
                  dispatch({ type: "setHotkey", hotkey: keys });
                }}
              />
            )}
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
            onClick={() => dispatch({ type: "setMode", mode: "ideas" })}
          >
            <Lightbulb aria-hidden className="size-4" />
            Ideas
          </button>
        </div>
      )}

      {/* The version stays, even with the controls hidden */}
      <VersionMark />
      {/* Said once after an update, until it is acknowledged */}
      <UpdateNote />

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
