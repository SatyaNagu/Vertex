/** Synthesised sound. No audio files: every sound is built on the spot. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let meter: AnalyserNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = false;
/** Overall level. A compressor after it keeps the loud moments from clipping. */
const LOUDNESS = 2.4;

function audio(): AudioContext | null {
  if (!ctx) {
    try {
      // Ask for the shortest path to the speakers the system can give.
      ctx = new AudioContext({ latencyHint: "interactive" });
    } catch {
      return null;
    }
    // An audio device left silent goes to sleep, and the first sound after that
    // arrives late or with its start cut off: exactly what a single short pop,
    // played after a pause to type, runs into. A tone far too quiet to hear
    // keeps the device awake for as long as the window is showing.
    const awake = ctx.createOscillator();
    const hush = ctx.createGain();
    awake.frequency.value = 38;
    hush.gain.value = 0.00002;
    awake.connect(hush).connect(ctx.destination);
    awake.start();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : LOUDNESS;
    meter = ctx.createAnalyser();
    master.connect(ctx.createDynamicsCompressor()).connect(meter).connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
  return ctx;
}

/** Browsers only let audio start from a click or key press: call this from one. */
export function unlockAudio() {
  audio();
}

export function setMuted(value: boolean) {
  muted = value;
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : LOUDNESS, ctx.currentTime, 0.03);
}

/** For checking the audio path: the context's state, how loud the output is right now, and the delay to the speakers. */
export function audioState(): { state: string; peak: number; delayMs: number } {
  if (!ctx || !meter) return { state: "not started", peak: 0, delayMs: 0 };
  const data = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(data);
  return {
    state: ctx.state,
    peak: data.reduce((m, v) => Math.max(m, Math.abs(v)), 0),
    delayMs: Math.round((ctx.baseLatency + (ctx.outputLatency || 0)) * 1000),
  };
}

// Nothing plays while the window is hidden.
document.addEventListener("visibilitychange", () => {
  if (!ctx) return;
  if (document.hidden) void ctx.suspend();
  else void ctx.resume();
});

/* ---------- building blocks ---------- */

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

interface Tone {
  f: number;
  to?: number;
  at?: number;
  dur: number;
  gain: number;
  type?: OscillatorType;
  attack?: number;
  out?: AudioNode;
}

function tone(o: Tone) {
  const c = audio();
  if (!c || !master) return;
  const t0 = c.currentTime + (o.at ?? 0);
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(o.gain, t0 + (o.attack ?? 0.008));
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  osc.connect(env).connect(o.out ?? master);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.05);
}

interface Noise {
  f: number;
  to?: number;
  at?: number;
  dur: number;
  gain: number;
  filter?: BiquadFilterType;
  q?: number;
  attack?: number;
  out?: AudioNode;
}

function noise(o: Noise) {
  const c = audio();
  if (!c || !master || !noiseBuffer) return;
  const t0 = c.currentTime + (o.at ?? 0);
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = o.filter ?? "bandpass";
  filter.Q.value = o.q ?? 1;
  filter.frequency.setValueAtTime(o.f, t0);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(o.gain, t0 + (o.attack ?? 0.006));
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(filter).connect(env).connect(o.out ?? master);
  src.start(t0, Math.random());
  src.stop(t0 + o.dur + 0.05);
}

// A major pentatonic ladder: any run of these sounds like progress.
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (semitones: number) => 392 * 2 ** (semitones / 12);

/* ---------- the list ---------- */

/**
 * A task is added: a small rising pop. All of it starts at once, with a click
 * at the very front, so it lands on the key press rather than after it.
 */
export function playAdd() {
  noise({ f: 3400, dur: 0.022, gain: 0.1, filter: "highpass", attack: 0.001 });
  tone({ f: 560, to: 880, dur: 0.085, gain: 0.17, attack: 0.002 });
  tone({ f: 1120, dur: 0.11, gain: 0.06, attack: 0.002 });
}

/** A task is given a weight: a note that climbs with it, and a soft one for taking it away. */
export function playLevel(level: number) {
  if (level === 0) {
    tone({ f: 420, to: 300, dur: 0.12, gain: 0.08, attack: 0.002 });
    return;
  }
  noise({ f: 3000, dur: 0.02, gain: 0.07, filter: "highpass", attack: 0.001 });
  for (let i = 0; i < level; i++) tone({ f: hz(LADDER[2 + i * 2]), at: i * 0.055, dur: 0.22, gain: 0.11, type: "triangle", attack: 0.002 });
}

/** A task is ticked off: it cracks into shards. */
export function playComplete() {
  noise({ f: 2600, dur: 0.07, gain: 0.22, filter: "highpass" });
  for (let i = 0; i < 4; i++) {
    tone({ f: rand(1800, 3600), at: 0.015 + i * 0.028, dur: 0.14, gain: 0.06, type: "triangle" });
  }
}

/** The shards reach the object. Each task in a row plays one step higher. */
export function playLand(step: number) {
  const s = LADDER[Math.min(Math.max(step, 0), LADDER.length - 1)];
  tone({ f: 160, to: 70, dur: 0.18, gain: 0.26 });
  tone({ f: hz(s), dur: 0.4, gain: 0.16, type: "triangle" });
  tone({ f: hz(s) * 2, dur: 0.2, gain: 0.05 });
}

/** The object is full. */
export function playFull() {
  tone({ f: 160, to: 60, dur: 0.25, gain: 0.3 });
  [0, 4, 7, 12, 16].forEach((s, i) => tone({ f: hz(s), at: i * 0.085, dur: 0.95, gain: 0.13, type: "triangle" }));
  tone({ f: hz(24), at: 0.43, dur: 1.6, gain: 0.07 });
}

/* ---------- the full object: its own ongoing sound ---------- */

interface Bed {
  c: AudioContext;
  bus: GainNode;
  /** Run fn at random gaps (seconds) for as long as this object stays full. */
  every: (min: number, max: number, fn: () => void, firstAfter?: number) => void;
  /** A held note. */
  drone: (f: number, gain: number, type?: OscillatorType) => GainNode;
}

const BEDS: Record<string, (b: Bed) => void> = {
  // Bubbling.
  flask: ({ bus, every }) => {
    every(0.08, 0.32, () => tone({ f: rand(260, 560), to: rand(750, 1500), dur: 0.07, gain: 0.07, out: bus }), 0.4);
  },
  // A warm chord with treasure glinting over it.
  chest: ({ bus, every, drone }) => {
    drone(220, 0.02);
    drone(277.2, 0.013);
    drone(330, 0.015);
    every(0.22, 0.75, () =>
      tone({ f: pick([1568, 1760, 2093, 2349, 2637, 3136]), dur: 0.55, gain: 0.04, out: bus }),
    );
  },
  // A glassy shimmer that swells and fades.
  crystal: ({ c, bus, every, drone }) => {
    const voices = [drone(880, 0.018), drone(1318.5, 0.013), drone(1760, 0.008)];
    const lfo = c.createOscillator();
    const depth = c.createGain();
    lfo.frequency.value = 0.35;
    depth.gain.value = 0.007;
    lfo.connect(depth);
    voices.forEach((v) => depth.connect(v.gain));
    lfo.start();
    every(0.7, 2.1, () => tone({ f: pick([1760, 2217.5, 2637, 3520]), dur: 1.3, gain: 0.04, out: bus }));
  },
  // Deep space.
  planet: ({ c, bus, drone }) => {
    drone(110, 0.05);
    drone(164.8, 0.03);
    drone(220.5, 0.015);
    if (!noiseBuffer) return;
    const wind = c.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 320;
    filter.Q.value = 0.7;
    const level = c.createGain();
    level.gain.value = 0.035;
    wind.connect(filter).connect(level).connect(bus);
    wind.start();
  },
};

let bed: { id: string; bus: GainNode; stop: () => void } | null = null;

/** Start the sound of a full object, or pass null to stop it. */
export function setAmbient(id: string | null) {
  if (bed?.id === id) return;
  bed?.stop();
  bed = null;
  if (!id) return;
  const c = audio();
  if (!c || !master) return;

  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.exponentialRampToValueAtTime(1, c.currentTime + 1);
  bus.connect(master);

  let alive = true;
  const timers = new Set<number>();
  const later = (fn: () => void, seconds: number) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      if (alive) fn();
    }, seconds * 1000);
    timers.add(t);
  };
  const every: Bed["every"] = (min, max, fn, firstAfter = min) => {
    const loop = () => {
      if (!document.hidden) fn();
      later(loop, rand(min, max));
    };
    later(loop, firstAfter);
  };
  const drone: Bed["drone"] = (f, gain, type = "sine") => {
    const osc = c.createOscillator();
    const level = c.createGain();
    osc.type = type;
    osc.frequency.value = f;
    level.gain.value = gain;
    osc.connect(level).connect(bus);
    osc.start();
    return level;
  };

  BEDS[id]?.({ c, bus, every, drone });
  bed = {
    id,
    bus,
    stop: () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
      bus.gain.cancelScheduledValues(c.currentTime);
      bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.1);
      window.setTimeout(() => bus.disconnect(), 800);
    },
  };
}

/* ---------- moments in an object's own action ---------- */

const CUES: Record<string, (out: AudioNode | undefined) => void> = {
  "heart.lub": () => {
    tone({ f: 100, to: 52, dur: 0.17, gain: 0.5 });
    tone({ f: 200, to: 95, dur: 0.08, gain: 0.1 });
  },
  "heart.dub": () => {
    tone({ f: 118, to: 62, dur: 0.13, gain: 0.36 });
  },
  "flask.pop": () => {
    tone({ f: 950, to: 190, dur: 0.13, gain: 0.26, type: "triangle" });
    noise({ f: 3000, dur: 0.05, gain: 0.16, filter: "highpass" });
  },
  // One whole flight: ignition, climb into the distance, the burn back down, touchdown.
  "rocket.launch": (out) => {
    const c = audio();
    if (!c || !noiseBuffer || !out) return;
    const t0 = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(160, t0);
    filter.frequency.exponentialRampToValueAtTime(950, t0 + 1.4);
    filter.frequency.exponentialRampToValueAtTime(260, t0 + 2.8);
    filter.frequency.exponentialRampToValueAtTime(700, t0 + 4.9);
    const level = c.createGain();
    level.gain.setValueAtTime(0.0001, t0);
    level.gain.exponentialRampToValueAtTime(0.42, t0 + 0.9);
    level.gain.exponentialRampToValueAtTime(0.03, t0 + 2.7);
    level.gain.exponentialRampToValueAtTime(0.03, t0 + 3.2);
    level.gain.exponentialRampToValueAtTime(0.3, t0 + 4.9);
    level.gain.exponentialRampToValueAtTime(0.0001, t0 + 5.4);
    src.connect(filter).connect(level).connect(out);
    src.start(t0);
    src.stop(t0 + 5.5);
    tone({ f: 120, to: 50, at: 5, dur: 0.22, gain: 0.3, out });
  },
  "chest.open": (out) => {
    tone({ f: 130, to: 230, dur: 0.38, gain: 0.09, type: "triangle", out });
    [1568, 1760, 2093, 2349, 2637, 3136].forEach((f, i) =>
      tone({ f, at: 0.2 + i * 0.06, dur: 0.6, gain: 0.06, out }),
    );
  },
  "crystal.rise": (out) => {
    tone({ f: 440, to: 1760, dur: 0.9, gain: 0.07, out });
    tone({ f: 2637, at: 0.75, dur: 1.4, gain: 0.06, out });
  },
  "sword.gleam": (out) => {
    tone({ f: 2200, to: 5200, dur: 0.5, gain: 0.04, out });
  },
  "sword.slash": (out) => {
    noise({ f: 500, to: 3200, dur: 0.2, gain: 0.4, q: 1.2, out });
    [2100, 3340, 4710].forEach((f) => tone({ f, at: 0.15, dur: 0.75, gain: 0.05, out }));
  },
  "planet.ring": (out) => {
    noise({ f: 300, to: 1500, dur: 1.1, gain: 0.1, q: 0.8, attack: 0.3, out });
    tone({ f: 220, to: 440, dur: 1.1, gain: 0.06, attack: 0.3, out });
  },
};

/** An object reached a moment in its action. Sounds stop if the object stops being full. */
export function playCue(name: string) {
  if (document.hidden) return;
  CUES[name]?.(bed?.bus);
}

/* ---------- the Ideas board: its own voice ---------- */

/**
 * A plucked string: bright at the front, mellowing as it dies away. The task
 * list speaks in pops, cracks and chimes; the Ideas board is a patch bay, so it
 * speaks in plucks, plugs and snips, lower and warmer.
 */
function pluck(o: { f: number; at?: number; dur?: number; gain: number; bright?: number }) {
  const c = audio();
  if (!c || !master) return;
  const t0 = c.currentTime + (o.at ?? 0);
  const dur = o.dur ?? 0.5;
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(o.f, t0);
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 3.5;
  filter.frequency.setValueAtTime(Math.min(o.f * (o.bright ?? 9), 9000), t0);
  filter.frequency.exponentialRampToValueAtTime(o.f * 1.3, t0 + dur * 0.55);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(o.gain, t0 + 0.003);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(filter).connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A plug going into a socket: a short, dull knock. */
const plug = (at = 0) => {
  tone({ f: 190, to: 84, at, dur: 0.075, gain: 0.24, attack: 0.002 });
  noise({ f: 1500, at, dur: 0.02, gain: 0.07, q: 2, attack: 0.001 });
};

// D minor pentatonic, from D3 up: every Ideas sound is drawn from it.
const D = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33];

export type IdeaSound =
  | "pull"
  | "plug"
  | "branch"
  | "splice"
  | "built"
  | "unbuilt"
  | "cut"
  | "menu"
  | "switch"
  | "new"
  | "goal"
  | "complete"
  | "reopen"
  | "step"
  | "stepDone"
  | "sheet";

const IDEA_SOUNDS: Record<IdeaSound, (n: number) => void> = {
  // A wire comes out of a socket: a quick zip.
  pull: () => {
    noise({ f: 500, to: 2600, dur: 0.11, gain: 0.06, q: 4, attack: 0.002 });
    pluck({ f: D[0], dur: 0.22, gain: 0.05, bright: 5 });
  },
  // A new feature is plugged in.
  plug: () => {
    plug();
    pluck({ f: D[3], at: 0.012, dur: 0.42, gain: 0.13 });
  },
  // A feature branches off another: the same plug, a fourth higher.
  branch: () => {
    plug();
    pluck({ f: D[5], at: 0.012, dur: 0.42, gain: 0.12 });
  },
  // A feature is set into the middle of a wire: two plugs, close together.
  splice: () => {
    plug();
    plug(0.07);
    pluck({ f: D[2], at: 0.01, dur: 0.3, gain: 0.1 });
    pluck({ f: D[4], at: 0.08, dur: 0.4, gain: 0.11 });
  },
  // A feature is built: a rising pair, higher the more of the idea is built.
  built: (n) => {
    const at = Math.min(Math.max(n, 0), D.length - 4);
    pluck({ f: D[at + 1], dur: 0.5, gain: 0.13 });
    pluck({ f: D[at + 3], at: 0.075, dur: 0.75, gain: 0.13 });
    tone({ f: D[at + 3] * 2, at: 0.075, dur: 0.5, gain: 0.035 });
  },
  unbuilt: () => pluck({ f: D[1], dur: 0.3, gain: 0.09, bright: 4 }),
  // A feature is cut away: a snip and a falling note.
  cut: () => {
    noise({ f: 4200, dur: 0.025, gain: 0.1, filter: "highpass", attack: 0.001 });
    noise({ f: 4200, at: 0.055, dur: 0.025, gain: 0.08, filter: "highpass", attack: 0.001 });
    tone({ f: 520, to: 150, at: 0.02, dur: 0.17, gain: 0.1, type: "triangle" });
  },
  // The radial menu opens: a soft tick.
  menu: () => {
    noise({ f: 2000, dur: 0.028, gain: 0.05, q: 6, attack: 0.001 });
    pluck({ f: D[5], dur: 0.12, gain: 0.035, bright: 4 });
  },
  // Another idea comes on screen: a page turning.
  switch: () => noise({ f: 1100, to: 340, dur: 0.17, gain: 0.05, q: 1.4, attack: 0.02 }),
  // A new idea: three strings, bottom to top.
  new: () => [D[0], D[3], D[5]].forEach((f, i) => pluck({ f, at: i * 0.07, dur: 0.6, gain: 0.12 })),
  // The final feature is added: the wires come together.
  goal: () => {
    plug();
    [D[4], D[6], D[8]].forEach((f, i) => pluck({ f, at: 0.02 + i * 0.06, dur: 0.6, gain: 0.1 }));
  },
  // The whole idea is finished.
  complete: () => {
    tone({ f: 110, to: 55, dur: 0.3, gain: 0.26 });
    [D[0], D[3], D[5], D[6], D[8], D[10]].forEach((f, i) => pluck({ f, at: i * 0.075, dur: 1.2, gain: 0.12 }));
    tone({ f: D[10] * 2, at: 0.46, dur: 1.6, gain: 0.05 });
  },
  reopen: () => [D[5], D[3]].forEach((f, i) => pluck({ f, at: i * 0.08, dur: 0.45, gain: 0.1 })),
  // A step is added to the idea's queue: a dry tap.
  step: () => {
    noise({ f: 2600, dur: 0.018, gain: 0.07, q: 3, attack: 0.001 });
    pluck({ f: D[7], dur: 0.16, gain: 0.08, bright: 5 });
  },
  // A step is finished: tap, then a note that climbs as the queue empties.
  stepDone: (n) => {
    const at = Math.min(Math.max(n, 0), D.length - 5);
    noise({ f: 2600, dur: 0.018, gain: 0.07, q: 3, attack: 0.001 });
    pluck({ f: D[at + 4], at: 0.01, dur: 0.5, gain: 0.12 });
  },
  // The steps open or close: a drawer.
  sheet: () => noise({ f: 300, to: 900, dur: 0.14, gain: 0.05, q: 1.2, attack: 0.03 }),
};

/** A sound from the Ideas board. `n` raises the pitch of the ones that climb. */
export function playIdea(name: IdeaSound, n = 0) {
  IDEA_SOUNDS[name](n);
}
