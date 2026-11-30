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
      ctx = new AudioContext();
    } catch {
      return null;
    }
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

/** For checking the audio path: the context's state and how loud the output is right now. */
export function audioState(): { state: string; peak: number } {
  if (!ctx || !meter) return { state: "not started", peak: 0 };
  const data = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(data);
  return { state: ctx.state, peak: data.reduce((m, v) => Math.max(m, Math.abs(v)), 0) };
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

/** A task is added: a small rising pop. */
export function playAdd() {
  tone({ f: 520, to: 840, dur: 0.09, gain: 0.16 });
  tone({ f: 1040, at: 0.05, dur: 0.1, gain: 0.07 });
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
