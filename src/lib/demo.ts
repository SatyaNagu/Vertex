import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OBJECTS } from "../three/objects";
import { drawnBySoftware, onPace } from "./pace";
import { weightOf, type Level } from "./store";

/** A stand-in task: it looks like a task, and it is never saved. */
export interface Ghost {
  id: string;
  title: string;
  level: Level;
  done: boolean;
  /** When it was ticked, so finished ones stack the way real ones do. */
  doneAt: number;
}

/** The lists the empty screen works through, one after another. */
const LISTS: [string, Level][][] = [
  [
    ["Push the save system fix", 2],
    ["Book the dentist", 1],
    ["Reply to the landlord", 0],
    ["Water the plants", 0],
  ],
  [
    ["Call the bank", 3],
    ["Render the turntable", 1],
    ["Back up the project", 0],
    ["Plan the weekend trip", 0],
  ],
  [
    ["Fix the jump buffering", 2],
    ["Buy a birthday gift", 1],
    ["Send the invoice", 0],
    ["Clean the desk", 0],
  ],
  [
    ["Pay the rent", 3],
    ["Retopologize the robot head", 1],
    ["Read two chapters", 0],
    ["Plan a coffee date", 0],
  ],
];

const START_MS = 1000; // an empty beat before a list begins, so it never flickers on and off
const APPEAR_MS = 420; // between one task arriving and the next
const TICK_MS = 1500; // between one task being finished and the next
const FULL_MS = 8000; // how long the full object is left to do its thing
const RESUME_MS = 350; // the least it waits after coming back, so nothing happens the instant the screen shows

/**
 * Where a run has got to: which list, and how many steps of it are done. Each
 * task arriving is a step, each task being finished is a step, and one more
 * clears the list for the next one.
 */
interface Place {
  round: number;
  step: number;
}

const listOf = (round: number) => LISTS[round % LISTS.length];

/** The list as it stands at a place, in the order a real list would be in. */
function ghostsAt({ round, step }: Place): Ghost[] {
  const list = listOf(round);
  const shown = Math.min(step, list.length);
  const ticked = Math.max(0, step - list.length);
  const ghosts = list.slice(0, shown).map(([title, level], i) => ({
    id: `ghost-${round}-${i}`,
    title,
    level,
    done: i < ticked,
    doneAt: i < ticked ? i + 1 : 0,
  }));
  // Open ones first, the heaviest on top; finished ones below, the latest first.
  const open = ghosts.filter((g) => !g.done).sort((a, b) => b.level - a.level);
  const done = ghosts.filter((g) => g.done).sort((a, b) => b.doneAt - a.doneAt);
  return [...open, ...done];
}

/** How long to stay at a place before taking the next step. */
function pause({ round, step }: Place): number {
  const n = listOf(round).length;
  if (step === 0) return START_MS;
  if (step < n) return APPEAR_MS;
  if (step === n) return TICK_MS;
  if (step < n * 2) return TICK_MS + (step % 2) * 320;
  return FULL_MS;
}

/**
 * What the screen does while the list is empty: a stand-in list arrives, gets
 * finished one task at a time, and fills the object, over and over, each time
 * with another shape picked at random. Nothing here touches what is saved.
 *
 * `empty` says there is no real task. While it is true the run is kept: `play`
 * moves it along, and when `play` stops (another screen, a hidden window) it
 * waits where it is and carries on from there. A real task ends the run, so the
 * next empty screen starts a new one.
 * `home` is the object the user has; a new run begins with it.
 * `onTick` is called as each stand-in task is finished.
 */
export function useDemo(play: boolean, empty: boolean, home: string, onTick: (ghost: Ghost) => void) {
  const [place, setPlace] = useState<Place>(() => ({ round: Math.floor(Math.random() * LISTS.length), step: 0 }));
  const [objectId, setObjectId] = useState(home);
  const shownRef = useRef(objectId);
  shownRef.current = objectId;
  const tickRef = useRef(onTick);
  tickRef.current = onTick;
  /** Time still to wait at this place, kept across a pause. */
  const left = useRef(0);
  // Asked for less motion, or on a computer where every frame is paid for by the
  // processor: one still picture of a list half done, instead of a show that never ends.
  const [calm, setCalm] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || drawnBySoftware(),
  );
  useEffect(() => {
    const see = () => {
      if (drawnBySoftware()) setCalm(true);
    };
    see();
    return onPace(see);
  }, []);

  // Shapes come out of a shuffled bag: random, never the same twice running, and all of them get seen.
  const bag = useRef<string[]>([]);
  const draw = useCallback((current: string) => {
    let at = bag.current.findIndex((id) => id !== current);
    if (at < 0) {
      const fresh = OBJECTS.map((o) => o.id).filter((id) => id !== current);
      for (let i = fresh.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fresh[i], fresh[j]] = [fresh[j], fresh[i]];
      }
      bag.current = [...fresh, ...bag.current];
      at = 0;
    }
    return bag.current.splice(at, 1)[0];
  }, []);

  // A different object was picked, or a real list ended and the next one was chosen: show that.
  useEffect(() => setObjectId(home), [home]);

  // A real task is on the list: the run is over.
  useEffect(() => {
    if (empty) return;
    left.current = 0;
    setPlace((p) => (p.step === 0 ? p : { round: p.round + 1, step: 0 }));
  }, [empty]);

  useEffect(() => {
    if (!play || !empty || calm) return;
    const wait = left.current > 0 ? Math.max(left.current, RESUME_MS) : pause(place);
    const due = performance.now() + wait;
    const timer = window.setTimeout(() => {
      left.current = 0;
      const n = listOf(place.round).length;
      if (place.step >= n * 2) {
        // The list clears, and another shape stands ready for the next one.
        setObjectId(draw(shownRef.current));
        setPlace({ round: place.round + 1, step: 0 });
        return;
      }
      if (place.step >= n) {
        const i = place.step - n;
        const [title, level] = listOf(place.round)[i];
        tickRef.current({ id: `ghost-${place.round}-${i}`, title, level, done: true, doneAt: i + 1 });
      }
      setPlace({ round: place.round, step: place.step + 1 });
    }, wait);
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(0, due - performance.now());
    };
  }, [play, empty, calm, place, draw]);

  const ghosts = useMemo(
    () => ghostsAt(calm ? { round: place.round, step: listOf(place.round).length + 2 } : place),
    [place, calm],
  );
  const progress = useMemo(() => {
    const weight = listOf(place.round).reduce((sum, [, level]) => sum + weightOf({ level }), 0);
    return ghosts.reduce((sum, g) => sum + (g.done ? weightOf(g) : 0), 0) / weight;
  }, [ghosts, place.round]);
  /** Show this object from now on (it was just picked by hand). */
  const show = useCallback((id: string) => setObjectId(id), []);

  return { ghosts, objectId, progress, show };
}
