import { useEffect, useReducer, useState } from "react";
import { OBJECTS } from "../three/objects";

export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
  completedAt: number | null;
}

/** A finished list, kept so nothing you did is lost when the list clears. */
export interface Batch {
  id: string;
  at: number;
  titles: string[];
}

export interface State {
  tasks: Task[];
  objectId: string;
  /** Smart choice: a new object on every launch and every finished list. */
  smart: boolean;
  muted: boolean;
  /** Whether the on-screen controls (object picker, History, key hints) are showing. */
  controls: boolean;
  /** Smart hide: go to the tray when minimised or when another window comes in front. */
  smartHide: boolean;
  history: Batch[];
}

export type Action =
  | { type: "add"; title: string }
  | { type: "toggle"; id: string }
  | { type: "rename"; id: string; title: string }
  | { type: "remove"; id: string }
  | { type: "restore"; task: Task; index: number }
  | { type: "reorder"; ids: string[] }
  /** Move every finished task into History. */
  | { type: "archiveDone" }
  /** Move tasks finished before today into History. */
  | { type: "sweep"; today: string }
  | { type: "setObject"; id: string }
  | { type: "setSmart"; smart: boolean }
  | { type: "mute"; muted: boolean }
  | { type: "setControls"; controls: boolean }
  | { type: "setSmartHide"; smartHide: boolean }
  | { type: "clearHistory" }
  /** Undo: put tasks, history and object back exactly as they were. */
  | { type: "rewind"; tasks: Task[]; history: Batch[]; objectId: string };

/* ---------- dates ---------- */

export function ymd(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** The current local date, kept fresh while the app sits open for days. */
export function useToday(): string {
  const [today, setToday] = useState(() => ymd());
  useEffect(() => {
    const check = () => setToday((prev) => (prev === ymd() ? prev : ymd()));
    const id = window.setInterval(check, 30_000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}

/* ---------- state ---------- */

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** Any object except the current one. */
export function otherObject(current: string): string {
  const rest = OBJECTS.filter((o) => o.id !== current);
  return rest[Math.floor(Math.random() * rest.length)].id;
}

const DEFAULTS: Omit<State, "tasks"> = {
  objectId: OBJECTS[0].id,
  smart: true,
  muted: false,
  controls: true,
  smartHide: true,
  history: [],
};

function seed(): State {
  const now = Date.now();
  const t = (title: string, done = false): Task => ({
    id: uid(),
    title,
    done,
    createdAt: now,
    completedAt: done ? now : null,
  });
  return {
    ...DEFAULTS,
    tasks: [
      t("Fix jump buffering in the platformer"),
      t("Retopologize the robot head"),
      t("Plan a coffee date"),
      t("Try a demo from the wishlist"),
      t("Render the turntable animation", true),
      t("Push the save system branch", true),
    ],
  };
}

const HISTORY_LIMIT = 300;

function archive(state: State, gone: (t: Task) => boolean): State {
  const finished = state.tasks.filter(gone);
  if (finished.length === 0) return state;
  const batch: Batch = {
    id: uid(),
    at: Math.max(...finished.map((t) => t.completedAt ?? t.createdAt)),
    titles: finished.map((t) => t.title),
  };
  return {
    ...state,
    tasks: state.tasks.filter((t) => !gone(t)),
    history: [batch, ...state.history].slice(0, HISTORY_LIMIT),
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add": {
      const task: Task = {
        id: uid(),
        title: action.title.trim(),
        done: false,
        createdAt: Date.now(),
        completedAt: null,
      };
      return { ...state, tasks: [task, ...state.tasks] };
    }
    case "toggle":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id ? { ...t, done: !t.done, completedAt: t.done ? null : Date.now() } : t,
        ),
      };
    case "rename":
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, title: action.title } : t)),
      };
    case "remove":
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case "restore": {
      const tasks = state.tasks.slice();
      tasks.splice(Math.min(action.index, tasks.length), 0, action.task);
      return { ...state, tasks };
    }
    case "reorder": {
      const rank = new Map(action.ids.map((id, i) => [id, i]));
      const tasks = state.tasks
        .slice()
        .sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
      return { ...state, tasks };
    }
    case "archiveDone":
      return archive(state, (t) => t.done);
    case "sweep":
      return archive(
        state,
        (t) => t.done && t.completedAt !== null && ymd(new Date(t.completedAt)) < action.today,
      );
    case "setObject":
      return { ...state, objectId: action.id };
    case "setSmart":
      return { ...state, smart: action.smart };
    case "mute":
      return { ...state, muted: action.muted };
    case "setControls":
      return { ...state, controls: action.controls };
    case "setSmartHide":
      return { ...state, smartHide: action.smartHide };
    case "clearHistory":
      return { ...state, history: [] };
    case "rewind":
      return { ...state, tasks: action.tasks, history: action.history, objectId: action.objectId };
  }
}

const KEY = "vertex:v1";
/** Where the data lived under the app's first name. Read once, then moved. */
const OLD_KEY = "fullheart:v2";

function load(): State {
  let state: State | null = null;
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) {
      raw = localStorage.getItem(OLD_KEY);
      if (raw) localStorage.setItem(KEY, raw);
    }
    localStorage.removeItem(OLD_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<State>;
      if (Array.isArray(saved.tasks)) {
        state = {
          tasks: saved.tasks,
          objectId: OBJECTS.some((o) => o.id === saved.objectId) ? saved.objectId! : DEFAULTS.objectId,
          smart: saved.smart ?? DEFAULTS.smart,
          muted: saved.muted ?? DEFAULTS.muted,
          controls: saved.controls ?? DEFAULTS.controls,
          smartHide: saved.smartHide ?? DEFAULTS.smartHide,
          history: Array.isArray(saved.history) ? saved.history : [],
        };
      }
    }
  } catch {
    /* fall through to the sample list */
  }
  state ??= seed();
  // Smart choice: every launch opens on a different object.
  return state.smart ? { ...state, objectId: otherObject(state.objectId) } : state;
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [state]);
  return [state, dispatch] as const;
}

/** Open tasks first, newest on top; finished ones below, most recent first. */
export function ordered(tasks: Task[]): Task[] {
  const open = tasks.filter((t) => !t.done);
  const done = tasks
    .filter((t) => t.done)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  return [...open, ...done];
}
