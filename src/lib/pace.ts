/**
 * How much the app asks of the computer.
 *
 * Nobody is asked whether their computer is fast. The app watches how long its
 * own frames take, and when the machine cannot keep up it asks for less: first
 * the costly finish (blur behind buttons, the sharpest 3D picture), then, if
 * that is not enough, a calmer 3D picture. A machine that keeps up never sees
 * any of this.
 *
 * 0 is everything, 1 is lighter, 2 is lightest.
 */
export type Pace = 0 | 1 | 2;

const KEY = "vertex:pace";
/** A lighter pace is kept between runs, and everything is tried again after this long. */
const RETRY_MS = 24 * 60 * 60 * 1000;

const FRAMES = 90; // frames looked at together: a second and a half on most screens
const SLOW_MS = 22; // a usual frame longer than this means fewer than 45 a second
const STUCK_MS = 50; // one frame this long is a visible hitch
const SMOOTH_MS = 18.5;
const SETTLE_MS = 3000; // after a start or a change, wait before judging again
const STEADY_RUNS = 30; // this many smooth looks in a row before trying for more

interface Saved {
  pace: Pace;
  /** When everything was last tried again. */
  tried: number;
  /** Set by hand in the saved value to keep one pace, for testing. */
  held?: boolean;
}

function read(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "") as Partial<Saved>;
    if (saved.pace === 0 || saved.pace === 1 || saved.pace === 2) {
      return { pace: saved.pace, tried: saved.tried ?? 0, held: saved.held === true };
    }
  } catch {
    /* nothing saved yet */
  }
  return { pace: 0, tried: 0 };
}

let saved = read();
let pace: Pace = saved.pace;
const listeners = new Set<(pace: Pace) => void>();

function apply() {
  document.documentElement.dataset.pace = String(pace);
}
apply();

function set(next: Pace, tried = saved.tried) {
  saved = { pace: next, tried };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* storage full or blocked: the pace still holds for this run */
  }
  if (next === pace) return;
  pace = next;
  apply();
  listeners.forEach((tell) => tell(pace));
}

export const getPace = () => pace;

let soft = false;
/** True when the 3D picture is drawn by the processor alone, with no graphics card at work. */
export const drawnBySoftware = () => soft;

/**
 * The 3D view says what draws its picture. With no graphics card at work every
 * frame is paid for by the processor, however smooth it looks on screen, so the
 * app goes straight to the lightest pace and does not try for more.
 */
export function noteGraphics(name: string) {
  if (soft || saved.held || !/swiftshader|basic render|llvmpipe|softpipe|software/i.test(name)) return;
  soft = true;
  document.documentElement.dataset.soft = "";
  // Whoever follows the pace hears of this too, also when the pace was the lightest already.
  if (pace === 2) listeners.forEach((tell) => tell(pace));
  else set(2);
}

/** Be told when the pace changes. Returns the way to stop being told. */
export function onPace(tell: (pace: Pace) => void): () => void {
  listeners.add(tell);
  return () => listeners.delete(tell);
}

/**
 * Watch the frames for as long as the app runs. Only frames drawn while the
 * window is on screen and in use are judged: a hidden or background window
 * says nothing about the computer.
 */
export function watchPace(): () => void {
  if (saved.held) return () => {};
  let raf = 0;
  let last = 0;
  let quietUntil = performance.now() + SETTLE_MS;
  let slowRuns = 0;
  let smoothRuns = 0;
  /** A try for more that fails is not repeated in this run. */
  let mayTry = Date.now() - saved.tried > RETRY_MS;
  let trying = false;
  const frames: number[] = [];

  const rest = () => {
    frames.length = 0;
    last = 0;
    slowRuns = 0;
    smoothRuns = 0;
    quietUntil = performance.now() + SETTLE_MS;
  };

  const judge = () => {
    const sorted = frames.slice().sort((a, b) => a - b);
    const usual = sorted[sorted.length >> 1];
    const stuck = sorted.filter((ms) => ms > STUCK_MS).length;
    // Frames that are all the same length are the screen's own speed (a 30 Hz
    // screen, a battery saver): slow by the clock, but steady, and nothing asked
    // for less would change it.
    const even = sorted[Math.floor(sorted.length * 0.9)] - sorted[Math.floor(sorted.length * 0.1)] < 2.5;
    frames.length = 0;
    const slow = (usual > SLOW_MS && !even) || stuck > FRAMES * 0.08;
    if (slow) {
      smoothRuns = 0;
      slowRuns += 1;
      // One slow look can be anything: another program starting, a file being saved.
      if (slowRuns < 2) return;
      if (trying) {
        // Trying for more did not hold: back to what worked, until another day.
        trying = false;
        mayTry = false;
        set(Math.min(2, pace + 1) as Pace, Date.now());
        rest();
      } else if (pace < 2) {
        set((pace + 1) as Pace);
        rest();
      }
      return;
    }
    slowRuns = 0;
    if (usual > SMOOTH_MS && !even) {
      smoothRuns = 0;
      return;
    }
    smoothRuns += 1;
    if (trying && smoothRuns >= 4) {
      // It held: this is the pace now.
      trying = false;
      set(pace, Date.now());
    } else if (!trying && pace > 0 && mayTry && !soft && smoothRuns >= STEADY_RUNS) {
      trying = true;
      set((pace - 1) as Pace);
      rest();
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !document.hasFocus()) {
      last = 0;
      return;
    }
    if (!last) {
      // Just came back: give it a moment before judging.
      last = now;
      quietUntil = Math.max(quietUntil, now + 2000);
      return;
    }
    const ms = now - last;
    last = now;
    // A gap this long is the computer sleeping or the window being moved, not a slow frame.
    if (ms > 1000 || now < quietUntil) return;
    frames.push(ms);
    if (frames.length >= FRAMES) judge();
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
