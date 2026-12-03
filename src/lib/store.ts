import { useEffect, useReducer, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { OBJECTS } from "../three/objects";
import { IN_DESKTOP_APP } from "./env";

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

/** One node of an idea: something it should have or do. Nodes can branch. */
export interface Feature {
  id: string;
  text: string;
  done: boolean;
  /** The feature this one branches from, or null when it hangs off the idea itself. */
  parent: string | null;
}

/** An idea: a title and the tree of features wired out of it. */
export interface Idea {
  id: string;
  title: string;
  color: string;
  features: Feature[];
  createdAt: number;
}

export type Mode = "tasks" | "ideas";

export const IDEA_COLORS = ["#ff4f7b", "#6cc4ff", "#5fe3c0", "#ffc94d", "#b4a5ff", "#ff7a59", "#ffab85"];

export interface State {
  /** Which workspace is showing: the task list or the ideas. */
  mode: Mode;
  ideas: Idea[];
  /** The one idea on screen. */
  ideaId: string | null;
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
  | { type: "setMode"; mode: Mode }
  | { type: "addIdea"; id: string; title?: string }
  | { type: "selectIdea"; id: string }
  | { type: "updateIdea"; id: string; patch: Partial<Pick<Idea, "title">> }
  | { type: "removeIdea"; id: string }
  | { type: "restoreIdea"; idea: Idea; index: number }
  /** Add an empty node under `parent`: after the sibling `after`, in front of the sibling `before`, or last. */
  | { type: "addFeature"; ideaId: string; id: string; parent: string | null; after?: string | null; before?: string | null }
  /** Replace an idea's whole tree (used by Undo). */
  | { type: "setFeatures"; ideaId: string; features: Feature[] }
  | { type: "updateFeature"; ideaId: string; featureId: string; patch: Partial<Pick<Feature, "text" | "done">> }
  | { type: "removeFeature"; ideaId: string; featureId: string }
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

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const updateIdea = (state: State, id: string, change: (idea: Idea) => Idea): State => ({
  ...state,
  ideas: state.ideas.map((idea) => (idea.id === id ? change(idea) : idea)),
});

/** Any object except the current one. */
export function otherObject(current: string): string {
  const rest = OBJECTS.filter((o) => o.id !== current);
  return rest[Math.floor(Math.random() * rest.length)].id;
}

const DEFAULTS: Omit<State, "tasks" | "ideas" | "ideaId"> = {
  mode: "tasks",
  objectId: OBJECTS[0].id,
  smart: true,
  muted: false,
  controls: true,
  smartHide: true,
  history: [],
};

/** A first install starts empty. */
function seed(): State {
  return { ...DEFAULTS, ideas: [], ideaId: null, tasks: [] };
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
    case "setMode":
      return { ...state, mode: action.mode };
    case "addIdea": {
      const idea: Idea = {
        id: action.id,
        title: action.title?.trim() ?? "",
        color: IDEA_COLORS[state.ideas.length % IDEA_COLORS.length],
        features: [],
        createdAt: Date.now(),
      };
      return { ...state, ideas: [...state.ideas, idea], ideaId: idea.id };
    }
    case "selectIdea":
      return { ...state, ideaId: action.id };
    case "updateIdea":
      return updateIdea(state, action.id, (idea) => ({ ...idea, ...action.patch }));
    case "removeIdea": {
      const at = state.ideas.findIndex((idea) => idea.id === action.id);
      const ideas = state.ideas.filter((idea) => idea.id !== action.id);
      // Deleting the idea on screen moves on to its neighbour.
      const ideaId =
        state.ideaId === action.id ? (ideas[Math.min(at, ideas.length - 1)]?.id ?? null) : state.ideaId;
      return { ...state, ideas, ideaId };
    }
    case "restoreIdea": {
      const ideas = state.ideas.slice();
      ideas.splice(Math.min(action.index, ideas.length), 0, action.idea);
      return { ...state, ideas, ideaId: action.idea.id };
    }
    case "addFeature":
      return updateIdea(state, action.ideaId, (idea) => {
        const node: Feature = { id: action.id, text: "", done: false, parent: action.parent };
        const features = idea.features.slice();
        const after = action.after ? features.findIndex((f) => f.id === action.after) : -1;
        const before = action.before ? features.findIndex((f) => f.id === action.before) : -1;
        if (after >= 0) features.splice(after + 1, 0, node);
        else if (before >= 0) features.splice(before, 0, node);
        else features.push(node);
        return { ...idea, features };
      });
    case "setFeatures":
      return updateIdea(state, action.ideaId, (idea) => ({ ...idea, features: action.features }));
    case "updateFeature":
      return updateIdea(state, action.ideaId, (idea) => ({
        ...idea,
        features: idea.features.map((f) => (f.id === action.featureId ? { ...f, ...action.patch } : f)),
      }));
    case "removeFeature":
      return updateIdea(state, action.ideaId, (idea) => {
        // A node goes together with everything that branches from it.
        const gone = new Set([action.featureId]);
        let grew = true;
        while (grew) {
          grew = false;
          for (const f of idea.features) {
            if (f.parent && gone.has(f.parent) && !gone.has(f.id)) {
              gone.add(f.id);
              grew = true;
            }
          }
        }
        return { ...idea, features: idea.features.filter((f) => !gone.has(f.id)) };
      });
    case "rewind":
      return { ...state, tasks: action.tasks, history: action.history, objectId: action.objectId };
  }
}

const KEY = "vertex:v1";
/** Where the data lived under the app's first name. Read once, then moved. */
const OLD_KEY = "fullheart:v2";

/*
 * Where the state is kept. In the desktop app it is a file of its own, written
 * by the app with backups beside it. The browser's storage holds a second copy:
 * it is all there is when the page runs in a browser, and it is where versions
 * before 1.1 kept everything, so it is what a first run of this one reads.
 */
let fromFile: string | null = null;

/** Read the saved file. Call once, before the first render. */
export async function prepareStore(): Promise<void> {
  if (!IN_DESKTOP_APP) return;
  try {
    fromFile = await invoke<string | null>("load_state");
  } catch {
    /* no file yet, or it could not be read: the browser's copy is used */
  }
}

let waiting: string | null = null;
let timer = 0;

/** Write to the file now, if anything is waiting to be written. */
function writeFile() {
  window.clearTimeout(timer);
  timer = 0;
  if (waiting === null) return;
  const json = waiting;
  waiting = null;
  void invoke("save_state", { json }).catch(() => {});
}

/** Keep both copies up to date. The file is written a moment later, so a burst of typing is one write. */
function persist(json: string) {
  try {
    localStorage.setItem(KEY, json);
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  if (!IN_DESKTOP_APP) return;
  waiting = json;
  if (!timer) timer = window.setTimeout(writeFile, 400);
}

if (IN_DESKTOP_APP) {
  // Hiding the window is the moment before most of the ways the app can end.
  document.addEventListener("visibilitychange", () => document.hidden && writeFile());
  window.addEventListener("pagehide", writeFile);
}

function load(): State {
  let state: State | null = null;
  try {
    let raw = fromFile ?? localStorage.getItem(KEY);
    if (!raw) {
      raw = localStorage.getItem(OLD_KEY);
      if (raw) localStorage.setItem(KEY, raw);
    }
    localStorage.removeItem(OLD_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<State>;
      if (Array.isArray(saved.tasks)) {
        // Someone upgrading from a version without Ideas starts with none, rather
        // than having samples dropped in beside their real tasks.
        // Version 0.2.0 had a tour made of tasks and one idea. It is gone, and so
        // is anything it left in saved data.
        const ideas: Idea[] = Array.isArray(saved.ideas)
          ? saved.ideas
              .filter((idea) => !(idea.id === "tour" && idea.title === "Start here"))
              .map((idea) => ({
                id: idea.id,
                title: idea.title,
                color: idea.color,
                createdAt: idea.createdAt,
                features: idea.features.map((f) => ({ ...f, parent: f.parent ?? null })),
              }))
          : [];
        state = {
          mode: saved.mode === "ideas" ? "ideas" : "tasks",
          ideas,
          ideaId: ideas.some((i) => i.id === saved.ideaId) ? saved.ideaId! : (ideas[0]?.id ?? null),
          tasks: saved.tasks.filter((t) => !("quest" in t)),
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
    /* fall through to a first install */
  }
  // A first install opens on the heart.
  if (!state) return seed();
  // Smart choice: every launch opens on a different object.
  return state.smart ? { ...state, objectId: otherObject(state.objectId) } : state;
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => persist(JSON.stringify(state)), [state]);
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
