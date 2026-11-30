import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  RingGeometry,
  SplineCurve,
  Vector2,
  type Matrix4,
} from "three";
import {
  Bin,
  backOut,
  clamp01,
  easeInOut,
  easeOut,
  fadeTexture,
  fillTogether,
  lightMaterial,
  makeFillable,
  merge,
  place,
  seg,
  tris,
  xf,
  type Fillable,
} from "./fillable";

export interface Frame {
  /** Seconds since the viewport started. */
  t: number;
  dt: number;
  /** Seconds since the object became full, or -1 while it is not. */
  fullT: number;
  /** Reduced motion: hold a still pose instead of moving. */
  calm: boolean;
  /** Announce a moment in the action, so a sound can go with it. */
  cue: (name: string) => void;
}

export interface ObjectInstance {
  root: Group;
  parts: Fillable[];
  faces: number;
  setFill: (progress: number) => number;
  update: (f: Frame) => void;
  /** 0 to 1: extra glow the object asks for this frame. */
  flash: number;
  dispose: () => void;
}

export interface ObjectDef {
  id: string;
  name: string;
  color: number;
  build: () => ObjectInstance;
}

/* ---------- shared colours for trim ---------- */

const GOLD = 0xffc94d;
const CREAM = 0xfff1e0;
const WOOD = 0xd9892e;
const STEEL = 0x9aa3c7;
const ROSE = 0xff4f7b;
const SKY = 0x6cc4ff;

const v2 = ([x, y]: number[]) => new Vector2(x, y);
const TAU = Math.PI * 2;

/** A smooth outline through a few hand-placed points, for lathed shapes. */
const smooth = (points: number[][], steps: number) =>
  new SplineCurve(points.map(v2)).getPoints(steps).map((p) => new Vector2(Math.max(0.001, p.x), p.y));

const bar = (w: number, h: number, d: number, x: number, y: number, z: number, rot?: [number, number, number]) =>
  tris(new BoxGeometry(w, h, d), place({ pos: [x, y, z], rot }));

/** A flat triangle given thickness: fins, blades of grass, anything cut from sheet. */
function prism(pts: [number, number][], thick: number): Float32Array {
  const h = thick / 2;
  const [a, b, c] = pts;
  const out = [a[0], a[1], h, b[0], b[1], h, c[0], c[1], h, a[0], a[1], -h, c[0], c[1], -h, b[0], b[1], -h];
  const side = (p: [number, number], q: [number, number]) =>
    out.push(p[0], p[1], h, p[0], p[1], -h, q[0], q[1], -h, p[0], p[1], h, q[0], q[1], -h, q[0], q[1], h);
  side(a, b);
  side(b, c);
  side(c, a);
  return new Float32Array(out);
}

/** True on the frame a timeline passes `at` (and again every `cycle` seconds, if given). */
function hit(prev: number, now: number, at: number, cycle?: number): boolean {
  if (now < 0) return false;
  if (cycle === undefined) return prev < at && now >= at;
  const before = prev < 0 ? -1 : Math.floor((prev - at) / cycle);
  return now >= at && Math.floor((now - at) / cycle) > before;
}

function assemble(
  root: Group,
  entries: { part: Fillable; dy?: number }[],
  bin: Bin,
  update: (f: Frame, self: ObjectInstance) => void,
): ObjectInstance {
  const parts = entries.map((e) => e.part);
  const self: ObjectInstance = {
    root,
    parts,
    faces: parts.reduce((n, p) => n + p.faces, 0),
    flash: 0,
    setFill: fillTogether(entries),
    update: (f) => update(f, self),
    dispose: () => {
      parts.forEach((p) => p.dispose());
      bin.empty();
    },
  };
  return self;
}

function def(id: string, name: string, color: number, build: (color: number) => ObjectInstance): ObjectDef {
  return { id, name, color, build: () => build(color) };
}

/* ---------- heart: an arrow through it; beats, and small hearts drift up ---------- */

function heartPositions(detail: number, scale = 1): Float32Array {
  const positions = tris(new IcosahedronGeometry(1, detail));
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const r = Math.hypot(x, y);
    const t = Math.atan2(x, y);
    const s = Math.sin(t);
    const hx = Math.sign(s) * Math.pow(Math.abs(s), 2.1) * 16;
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    positions[i] = ((r * hx) / 17) * scale;
    positions[i + 1] = ((r * hy) / 17 + 0.14) * scale;
    positions[i + 2] = positions[i + 2] * 0.52 * scale;
  }
  return positions;
}

const heart = def("heart", "Heart", ROSE, (color) => {
  const bin = new Bin();
  const root = new Group();
  const body = makeFillable(heartPositions(3), color);

  // The arrow is modelled lying along x, then tipped through the heart.
  const through = place({ rot: [0, 0.5, 0.55] });
  const shaft = makeFillable(
    xf(tris(new CylinderGeometry(0.028, 0.028, 2.3, 8), place({ rot: [0, 0, Math.PI / 2] })), through),
    WOOD,
  );
  const tips = makeFillable(
    xf(
      merge(
        tris(new ConeGeometry(0.1, 0.28, 8), place({ rot: [0, 0, -Math.PI / 2], pos: [1.27, 0, 0] })),
        bar(0.32, 0.17, 0.012, -1.08, 0, 0),
        bar(0.32, 0.012, 0.17, -1.08, 0, 0),
      ),
      through,
    ),
    GOLD,
  );
  const beating = new Group();
  beating.add(body.group, shaft.group, tips.group);
  root.add(beating);

  // Small hearts that drift up while it beats.
  const miniGeo = bin.add(new BufferGeometry());
  miniGeo.setAttribute("position", new BufferAttribute(heartPositions(1, 0.11), 3));
  const miniMat = bin.add(lightMaterial(0xff8fae));
  miniMat.opacity = 0.9;
  const minis = Array.from({ length: 6 }, () => {
    const m = new Mesh(miniGeo, miniMat);
    m.visible = false;
    root.add(m);
    return m;
  });

  // Each beat sends a ring across the floor.
  const pulseMat = bin.add(lightMaterial(color));
  const pulse = new Mesh(bin.add(new RingGeometry(0.92, 1, 48)), pulseMat);
  pulse.rotation.x = -Math.PI / 2;
  pulse.position.y = -1.07;
  root.add(pulse);

  let prev = -1;
  return assemble(root, [{ part: body }, { part: shaft }, { part: tips }], bin, (f, self) => {
    let scale = 1;
    self.flash = 0;
    const on = f.fullT >= 0 && !f.calm;
    pulseMat.opacity = 0;
    if (on) {
      const local = f.fullT % 1.35;
      const p = local / 1.35;
      const bump = (c: number) => Math.exp(-(((p - c) / 0.055) ** 2));
      const beat = bump(0.12) + 0.7 * bump(0.32);
      scale += 0.05 * beat;
      self.flash = 0.5 * beat;
      if (hit(prev, f.fullT, 0.12 * 1.35, 1.35)) f.cue("heart.lub");
      if (hit(prev, f.fullT, 0.32 * 1.35, 1.35)) f.cue("heart.dub");
      const u = seg(local, 0.16, 1.1);
      pulse.scale.setScalar(0.7 + 1.9 * easeOut(u));
      pulseMat.opacity = u > 0 && u < 1 ? 0.5 * (1 - u) : 0;
    }
    prev = f.fullT;
    beating.scale.setScalar(scale);
    minis.forEach((m, i) => {
      m.visible = on;
      if (!on) return;
      const u = (f.fullT * 0.22 + i / minis.length) % 1;
      m.position.set(Math.sin(i * 2.3 + f.t * 0.9) * (0.35 + 0.5 * u), 0.5 + u * 1.4, Math.cos(i * 1.9) * 0.3);
      m.rotation.y = f.t * 1.2 + i;
      m.scale.setScalar(Math.sin(Math.PI * u) * Math.min(1, f.fullT) * (0.8 + (i % 3) * 0.25));
    });
  });
});

/* ---------- flask: banded and labelled; the cork pops and it bubbles over ---------- */

const flask = def("flask", "Flask", 0x5fe3c0, (color) => {
  const bin = new Bin();
  const root = new Group();
  const profile = smooth(
    [
      [0.001, -0.8],
      [0.46, -0.79],
      [0.74, -0.52],
      [0.8, -0.16],
      [0.64, 0.2],
      [0.3, 0.44],
      [0.23, 0.54],
      [0.23, 0.74],
      [0.31, 0.82],
    ],
    20,
  );
  const glass = makeFillable(tris(new LatheGeometry(profile, 18)), color);
  // Brass: a foot ring, a collar on the neck, and the frame of the label.
  const brass = makeFillable(
    merge(
      tris(new CylinderGeometry(0.5, 0.56, 0.09, 18), place({ pos: [0, -0.84, 0] })),
      tris(new CylinderGeometry(0.265, 0.265, 0.07, 18, 1, true), place({ pos: [0, 0.5, 0] })),
      tris(new CylinderGeometry(0.34, 0.34, 0.05, 18, 1, true), place({ pos: [0, 0.82, 0] })),
      bar(0.5, 0.36, 0.02, 0, -0.2, 0.79),
    ),
    GOLD,
  );
  const label = makeFillable(
    merge(bar(0.42, 0.28, 0.02, 0, -0.2, 0.805), tris(new OctahedronGeometry(0.07), place({ pos: [0, -0.2, 0.83], scale: [1, 1, 0.3] }))),
    CREAM,
  );
  const cork = makeFillable(tris(new CylinderGeometry(0.21, 0.17, 0.24, 14)), WOOD);
  cork.group.position.y = 0.92;
  root.add(glass.group, brass.group, label.group, cork.group);

  const bubbleGeo = bin.add(new IcosahedronGeometry(0.05, 1));
  const bubbleMat = bin.add(lightMaterial(0xd8fff3));
  bubbleMat.opacity = 0.9;
  const bubbles = Array.from({ length: 9 }, () => {
    const m = new Mesh(bubbleGeo, bubbleMat);
    m.visible = false;
    root.add(m);
    return m;
  });

  let prev = -1;
  return assemble(
    root,
    [{ part: glass }, { part: brass }, { part: label }, { part: cork, dy: 0.92 }],
    bin,
    (f) => {
      const on = f.fullT >= 0 && !f.calm;
      if (on && hit(prev, f.fullT, 0.05)) f.cue("flask.pop");
      prev = f.fullT;
      bubbles.forEach((b, i) => {
        b.visible = on;
        if (!on) return;
        // Out of the neck and up, spreading as they rise.
        const u = (f.fullT * 0.42 + i / bubbles.length) % 1;
        const r = 0.05 + 0.36 * u;
        b.position.set(Math.sin(i * 2.4 + f.t * 1.3) * r, 0.74 + u * 1.15, Math.cos(i * 1.7 + f.t * 1.1) * r);
        b.scale.setScalar(Math.sin(Math.PI * u) * seg(f.fullT, 0.3, 0.9) * (1 + ((i * 37) % 10) / 8));
      });
      // The cork pops off and hangs beside the neck.
      const off = !on ? 0 : backOut(seg(f.fullT, 0, 0.5));
      cork.group.position.set(0.52 * off, 0.92 + 0.3 * off + (on ? Math.sin(f.t * 1.7) * 0.03 : 0), 0);
      cork.group.rotation.z = -0.8 * off + (on ? Math.sin(f.t * 1.1) * 0.12 : 0);
    },
  );
});

/* ---------- rocket: nose cone, porthole, fins; launches and lands in its own smoke ---------- */

const rocket = def("rocket", "Rocket", 0xff7a59, (color) => {
  const bin = new Bin();
  const root = new Group();
  const hull = makeFillable(
    tris(
      new LatheGeometry(
        smooth(
          [
            [0.2, -0.62],
            [0.3, -0.44],
            [0.31, 0],
            [0.28, 0.42],
          ],
          9,
        ),
        16,
      ),
    ),
    color,
  );
  const nose = makeFillable(
    tris(
      new LatheGeometry(
        smooth(
          [
            [0.28, 0.44],
            [0.2, 0.68],
            [0.09, 0.88],
            [0.001, 0.99],
          ],
          8,
        ),
        16,
      ),
    ),
    CREAM,
  );
  const fins = makeFillable(
    merge(
      ...[0, 1, 2].map((i) =>
        xf(
          prism(
            [
              [0.29, -0.08],
              [0.66, -0.82],
              [0.27, -0.58],
            ],
            0.06,
          ),
          place({ rot: [0, (i * TAU) / 3 + 0.5, 0] }),
        ),
      ),
    ),
    0xd9413a,
  );
  const metal = makeFillable(
    merge(
      tris(new CylinderGeometry(0.29, 0.295, 0.06, 16, 1, true), place({ pos: [0, 0.43, 0] })),
      tris(new CylinderGeometry(0.31, 0.31, 0.05, 16, 1, true), place({ pos: [0, -0.36, 0] })),
      tris(new CylinderGeometry(0.13, 0.22, 0.17, 16, 1, true), place({ pos: [0, -0.7, 0] })),
      tris(new CylinderGeometry(0.155, 0.155, 0.05, 14), place({ rot: [Math.PI / 2, 0, 0], pos: [0, 0.12, 0.3] })),
    ),
    STEEL,
  );
  const glass = makeFillable(
    tris(new CylinderGeometry(0.11, 0.11, 0.05, 14), place({ rot: [Math.PI / 2, 0, 0], pos: [0, 0.12, 0.325] })),
    SKY,
  );
  const ship = new Group();
  ship.add(hull.group, nose.group, fins.group, metal.group, glass.group);
  root.add(ship);

  const flameMat = bin.add(lightMaterial(0xffd9a0));
  const flame = new Mesh(bin.add(new ConeGeometry(0.16, 0.55, 8).rotateX(Math.PI).translate(0, -0.275, 0)), flameMat);
  flame.position.y = -0.78;
  flame.visible = false;
  ship.add(flame);

  // Smoke rolls out across the pad at lift-off and again at touchdown.
  const puffMat = bin.add(lightMaterial(0xd9d4ea));
  const puffGeo = bin.add(new IcosahedronGeometry(0.3, 1));
  const puffs = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(puffGeo, puffMat);
    m.userData.a = (i / 7) * TAU + 0.3;
    m.visible = false;
    root.add(m);
    return m;
  });

  const CYCLE = 6.4;
  const APEX = 4.4;
  let prev = -1;
  return assemble(
    root,
    [{ part: hull }, { part: nose }, { part: fins }, { part: metal }, { part: glass }],
    bin,
    (f) => {
      let y = 0;
      let x = 0;
      let spin = 0;
      let burn = 0;
      let squash = 1;
      let smoke = -1;
      const on = f.fullT >= 0 && !f.calm;
      if (on && hit(prev, f.fullT, 0, CYCLE)) f.cue("rocket.launch");
      prev = f.fullT;
      if (on) {
        const c = f.fullT % CYCLE;
        if (c < 0.9) {
          const u = c / 0.9;
          burn = u;
          x = Math.sin(f.t * 70) * 0.012 * u;
        } else if (c < 2.6) {
          const u = (c - 0.9) / 1.7;
          y = APEX * u * u;
          spin = TAU * easeInOut(u);
          burn = 1;
        } else if (c < 3.2) {
          y = APEX;
        } else if (c < 5) {
          const u = (c - 3.2) / 1.8;
          y = APEX * (1 - easeOut(u));
          burn = 0.55 + 0.45 * u;
        } else if (c < 5.35) {
          const u = (c - 5) / 0.35;
          squash = 1 - 0.06 * Math.sin(Math.PI * u);
          burn = 1 - u;
        }
        if (c > 0.35 && c < 2.1) smoke = (c - 0.35) / 1.75;
        else if (c > 4.7 && c < 6) smoke = (c - 4.7) / 1.3;
      }
      ship.position.set(x, y, 0);
      ship.rotation.y = spin;
      ship.scale.set(1, squash, 1);
      flame.visible = burn > 0.01;
      flame.scale.set(1, burn * (0.8 + 0.35 * Math.sin(f.t * 45)), 1);
      flameMat.opacity = 0.85 * Math.min(1, burn * 2);
      puffMat.opacity = smoke < 0 ? 0 : 0.3 * (1 - smoke);
      puffs.forEach((p, i) => {
        p.visible = smoke >= 0;
        if (smoke < 0) return;
        const r = 0.25 + 1.15 * easeOut(smoke) * (0.8 + (i % 3) * 0.15);
        p.position.set(Math.cos(p.userData.a as number) * r, -0.9 + 0.12 * smoke, Math.sin(p.userData.a as number) * r);
        p.scale.setScalar(0.5 + 1.1 * smoke);
      });
    },
  );
});

/* ---------- chest: the lid swings open on a pile of treasure ---------- */

const chest = def("chest", "Chest", GOLD, (color) => {
  const bin = new Bin();
  const root = new Group();
  const W = 1.56;
  const H = 0.7;
  const D = 1;
  const R = D / 2;
  const TOP = -0.12; // the rim of the base
  const MID = TOP - H / 2;

  // Wood: an open box. Dropping the top face lets you see inside once the lid lifts.
  const box = bar(W, H, D, 0, MID, 0);
  const open: number[] = [];
  for (let i = 0; i < box.length; i += 9) {
    const top = box[i + 1] > TOP - 0.01 && box[i + 4] > TOP - 0.01 && box[i + 7] > TOP - 0.01;
    if (!top) for (let k = 0; k < 9; k++) open.push(box[i + k]);
  }
  const body = makeFillable(new Float32Array(open), WOOD);

  // Metal: four feet, straps front and back, a lip round the opening, and the lock plate.
  const baseMetal = makeFillable(
    merge(
      ...[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => bar(0.18, 0.1, 0.18, sx * (W / 2 - 0.07), TOP - H - 0.04, sz * (D / 2 - 0.07))),
      ),
      ...[-0.46, 0.46].flatMap((x) => [
        bar(0.15, H, 0.035, x, MID, D / 2 + 0.012),
        bar(0.15, H, 0.035, x, MID, -D / 2 - 0.012),
      ]),
      bar(W + 0.07, 0.075, 0.05, 0, TOP - 0.03, D / 2 + 0.012),
      bar(W + 0.07, 0.075, 0.05, 0, TOP - 0.03, -D / 2 - 0.012),
      bar(0.05, 0.075, D, W / 2 + 0.012, TOP - 0.03, 0),
      bar(0.05, 0.075, D, -W / 2 - 0.012, TOP - 0.03, 0),
      bar(0.2, 0.2, 0.05, 0, TOP - 0.2, D / 2 + 0.03),
    ),
    color,
  );

  // The lid: half a cylinder lying along x, built with its hinge edge on the local origin.
  const arch = (radius: number, length: number, x: number) =>
    xf(
      tris(
        new CylinderGeometry(radius, radius, length, 14, 1, false, 0, Math.PI),
        place({ rot: [0, 0, Math.PI / 2], pos: [x, 0, 0] }),
      ),
      place({ pos: [0, 0, R] }),
    );
  const lidWood = makeFillable(arch(R, W, 0), WOOD);
  const lidMetal = makeFillable(
    merge(
      arch(R + 0.022, 0.15, -0.46),
      arch(R + 0.022, 0.15, 0.46),
      bar(W + 0.07, 0.075, 0.05, 0, 0.035, D + 0.012),
      bar(W + 0.07, 0.075, 0.05, 0, 0.035, -0.012),
      bar(0.16, 0.16, 0.05, 0, 0.02, D + 0.045),
    ),
    color,
  );
  const lid = new Group();
  lid.position.set(0, TOP, -R);
  lid.add(lidWood.group, lidMetal.group);
  root.add(body.group, baseMetal.group, lid);

  // What is inside: a heap of gold with three gems on it.
  const treasure = new Group();
  const gold = bin.add(
    new MeshStandardMaterial({
      color: 0xffd45e,
      emissive: 0xffb020,
      emissiveIntensity: 0.4,
      flatShading: true,
      roughness: 0.35,
    }),
  );
  const mound = new Mesh(bin.add(new IcosahedronGeometry(0.5, 2)), gold);
  mound.scale.set(1.36, 0.46, 0.84);
  mound.position.y = TOP - 0.1;
  treasure.add(mound);
  const gemGeo = bin.add(new OctahedronGeometry(0.11));
  const gems: [number, number, number, number][] = [
    [ROSE, -0.36, 0.08, 0.12],
    [SKY, 0.3, 0.1, -0.1],
    [0x5fe3c0, 0.02, 0.15, 0.2],
  ];
  for (const [tint, x, y, z] of gems) {
    const gem = new Mesh(
      gemGeo,
      bin.add(
        new MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.45, flatShading: true, roughness: 0.2 }),
      ),
    );
    gem.position.set(x, TOP + y, z);
    gem.rotation.set(0.4, x * 3, 0.3);
    treasure.add(gem);
  }
  treasure.visible = false;
  root.add(treasure);

  const lightMat = bin.add(lightMaterial(0xffe9a8, fadeTexture()));
  const light = new Mesh(bin.add(new CylinderGeometry(0.78, 0.42, 1.3, 14, 1, true)), lightMat);
  light.position.y = TOP + 0.65;
  root.add(light);

  const sparkGeo = bin.add(new OctahedronGeometry(0.05));
  const sparkMat = bin.add(lightMaterial(0xfff0b8));
  sparkMat.opacity = 0.95;
  const sparks = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(sparkGeo, sparkMat);
    m.visible = false;
    m.userData.x = Math.sin(i * 2.1) * 0.5;
    m.userData.z = Math.cos(i * 3.3) * 0.25;
    root.add(m);
    return m;
  });

  let prev = -1;
  return assemble(
    root,
    [{ part: body }, { part: baseMetal }, { part: lidWood, dy: TOP }, { part: lidMetal, dy: TOP }],
    bin,
    (f) => {
      const on = f.fullT >= 0;
      if (on && !f.calm && hit(prev, f.fullT, 0.02)) f.cue("chest.open");
      prev = f.fullT;
      const open = !on ? 0 : f.calm ? 1 : backOut(seg(f.fullT, 0, 0.7));
      lid.rotation.x = -1.3 * open + (on && !f.calm ? Math.sin(f.t * 1.6) * 0.03 : 0);
      treasure.visible = open > 0.02;
      treasure.scale.setScalar(0.8 + 0.2 * clamp01(open));
      lightMat.opacity = clamp01(open) * (0.3 + (f.calm ? 0 : 0.08 * Math.sin(f.t * 5)));
      sparks.forEach((s, i) => {
        s.visible = on && !f.calm;
        if (!s.visible) return;
        const u = (f.fullT * 0.5 + i / 7) % 1;
        s.position.set(s.userData.x as number, TOP + 0.05 + u * 1.3, s.userData.z as number);
        s.rotation.y = f.t * 2 + i;
        s.scale.setScalar(Math.sin(Math.PI * u) * Math.min(1, f.fullT));
      });
    },
  );
});

/* ---------- crystal: a cluster on rock; lifts free, spins, throws rays, shards orbit ---------- */

const crystal = def("crystal", "Crystal", SKY, (color) => {
  const bin = new Bin();
  const root = new Group();
  const spike = (m?: Matrix4) =>
    tris(
      new LatheGeometry(
        [
          [0.001, -0.82],
          [0.28, -0.62],
          [0.36, 0.4],
          [0.2, 0.74],
          [0.001, 0.98],
        ].map(v2),
        6,
      ),
      m,
    );
  const blue = makeFillable(
    merge(
      spike(place({ pos: [0, 0.06, 0], scale: [1, 0.94, 1] })),
      spike(place({ pos: [0.42, -0.36, 0.05], rot: [0, 0.4, -0.5], scale: 0.52 })),
      spike(place({ pos: [-0.4, -0.42, -0.1], rot: [0, 1.1, 0.55], scale: 0.46 })),
    ),
    color,
  );
  const violet = makeFillable(
    merge(
      spike(place({ pos: [0.06, -0.46, 0.4], rot: [0.6, 0.2, 0], scale: 0.38 })),
      spike(place({ pos: [-0.12, -0.5, -0.42], rot: [-0.65, 0.7, 0.1], scale: 0.34 })),
      spike(place({ pos: [0.58, -0.6, -0.3], rot: [-0.3, 0, -0.75], scale: 0.26 })),
      spike(place({ pos: [-0.56, -0.62, 0.3], rot: [0.35, 0, 0.8], scale: 0.24 })),
    ),
    0xa58bff,
  );
  // The rock it grows from: a squashed ball with its surface pushed about.
  const stone = tris(new IcosahedronGeometry(0.66, 2));
  for (let i = 0; i < stone.length; i += 3) {
    const bump = 1 + 0.16 * Math.sin(stone[i] * 7.3 + stone[i + 1] * 5.1 + stone[i + 2] * 9.7);
    stone[i] *= bump * 1.3;
    stone[i + 1] = stone[i + 1] * bump * 0.3 - 0.86;
    stone[i + 2] *= bump * 1.1;
  }
  const rock = makeFillable(stone, 0x8e86b6);
  const cluster = new Group();
  cluster.add(blue.group, violet.group);
  root.add(rock.group, cluster);

  // Eight thin rays lying on the floor, bright at the centre.
  const RAYS = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < RAYS; i++) {
    const ang = (i / RAYS) * TAU;
    const w = 0.07;
    pos.push(0, 0, 0, Math.cos(ang - w) * 2.3, 0, Math.sin(ang - w) * 2.3, Math.cos(ang + w) * 2.3, 0, Math.sin(ang + w) * 2.3);
    uv.push(0.5, 0, 0, 1, 1, 1);
  }
  const rayGeo = bin.add(new BufferGeometry());
  rayGeo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  rayGeo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  const rayMat = bin.add(lightMaterial(color, fadeTexture()));
  const rays = new Mesh(rayGeo, rayMat);
  rays.position.y = -1.07;
  root.add(rays);

  const moteGeo = bin.add(new OctahedronGeometry(0.06));
  const moteMat = bin.add(lightMaterial(0xcfeaff));
  const motes = Array.from({ length: 7 }, () => {
    const m = new Mesh(moteGeo, moteMat);
    m.visible = false;
    root.add(m);
    return m;
  });

  let spin = 0;
  let vel = 0;
  let prev = -1;
  return assemble(root, [{ part: rock }, { part: blue }, { part: violet }], bin, (f) => {
    const on = f.fullT >= 0;
    if (on && !f.calm && hit(prev, f.fullT, 0.02)) f.cue("crystal.rise");
    prev = f.fullT;
    const amt = !on ? 0 : f.calm ? 1 : easeOut(seg(f.fullT, 0, 0.9));
    const moving = on && !f.calm;
    vel += ((moving ? 2.2 : 0) - vel) * (1 - Math.exp(-f.dt * 2.5));
    spin += vel * f.dt;
    cluster.position.y = amt * 0.3 + (moving ? Math.sin(f.t * 1.4) * 0.04 : 0);
    cluster.rotation.y = spin;
    rayMat.opacity = amt * (0.3 + (moving ? 0.14 * Math.sin(f.t * 3) : 0));
    if (moving) rays.rotation.y = -f.t * 0.4;
    moteMat.opacity = 0.9 * amt;
    motes.forEach((m, i) => {
      m.visible = moving;
      if (!moving) return;
      const a = f.t * (0.7 + (i % 3) * 0.2) + (i / motes.length) * TAU;
      const r = 1 + (i % 2) * 0.22;
      m.position.set(Math.cos(a) * r, 0.1 + Math.sin(f.t * 1.3 + i) * 0.45, Math.sin(a) * r);
      m.rotation.set(f.t * 2, f.t * 1.5 + i, 0);
      m.scale.setScalar(amt * (0.7 + (i % 3) * 0.3));
    });
  });
});

/* ---------- sword: gold hilt, wrapped grip, a gem; a gleam, then one slash ---------- */

const sword = def("sword", "Sword", 0xc9d6ff, (color) => {
  const bin = new Bin();
  const root = new Group();
  const blade = makeFillable(
    tris(
      new LatheGeometry(
        [
          [0.001, 1],
          [0.06, 0.88],
          [0.115, 0.62],
          [0.105, -0.27],
        ].map(v2),
        4,
      ),
      place({ scale: [1, 1, 0.28] }),
    ),
    color,
  );
  // The fuller: a groove down the blade, read as a darker strip on both faces.
  const fuller = makeFillable(merge(bar(0.03, 0.78, 0.012, 0, 0.18, 0.031), bar(0.03, 0.78, 0.012, 0, 0.18, -0.031)), 0x8793c4);
  const hilt = makeFillable(
    merge(
      bar(0.3, 0.12, 0.17, 0, -0.33, 0),
      ...[-1, 1].flatMap((s) => [
        tris(
          new CylinderGeometry(0.035, 0.055, 0.3, 8),
          place({ rot: [0, 0, s * (-Math.PI / 2 + 0.22)], pos: [s * 0.29, -0.3, 0] }),
        ),
        tris(new IcosahedronGeometry(0.065, 1), place({ pos: [s * 0.45, -0.265, 0] })),
      ]),
      tris(new CylinderGeometry(0.07, 0.07, 0.035, 10), place({ pos: [0, -0.75, 0] })),
      tris(new IcosahedronGeometry(0.105, 1), place({ pos: [0, -0.85, 0] })),
    ),
    GOLD,
  );
  const grip = makeFillable(
    merge(
      tris(new CylinderGeometry(0.052, 0.052, 0.36, 10), place({ pos: [0, -0.57, 0] })),
      ...[-0.68, -0.6, -0.52, -0.44].map((y) =>
        tris(new CylinderGeometry(0.064, 0.064, 0.03, 10), place({ pos: [0, y, 0] })),
      ),
    ),
    0xa8663a,
  );
  const gem = makeFillable(
    merge(
      tris(new OctahedronGeometry(0.07), place({ pos: [0, -0.33, 0.09], scale: [1, 1, 0.5] })),
      tris(new OctahedronGeometry(0.07), place({ pos: [0, -0.33, -0.09], scale: [1, 1, 0.5] })),
    ),
    ROSE,
  );

  // Swing from the grip.
  const whole = new Group();
  whole.position.y = 0.5;
  whole.add(blade.group, fuller.group, hilt.group, grip.group, gem.group);
  const pivot = new Group();
  pivot.position.y = -0.5;
  pivot.add(whole);
  root.add(pivot);

  const gleamMat = bin.add(lightMaterial(0xffffff));
  const gleam = new Mesh(bin.add(new OctahedronGeometry(0.1)), gleamMat);
  gleam.scale.set(1.5, 0.5, 0.6);
  gleam.visible = false;
  whole.add(gleam);

  const arcMat = bin.add(lightMaterial(color));
  const arc = new Mesh(bin.add(new RingGeometry(1.08, 1.5, 24, 1, Math.PI / 2 - 2, 2.45)), arcMat);
  arc.position.y = -0.5;
  root.add(arc);

  const CYCLE = 4.8;
  let prev = -1;
  return assemble(
    root,
    [{ part: blade }, { part: fuller }, { part: hilt }, { part: grip }, { part: gem }],
    bin,
    (f, self) => {
      let angle = 0;
      let glint = -1;
      let trail = 0;
      self.flash = 0;
      const on = f.fullT >= 0 && !f.calm;
      if (on) {
        if (hit(prev, f.fullT, 0.3, CYCLE)) f.cue("sword.gleam");
        if (hit(prev, f.fullT, 1.3, CYCLE)) f.cue("sword.slash");
        const c = (f.fullT + CYCLE - 0.3) % CYCLE;
        if (c < 0.55) glint = c / 0.55;
        if (c >= 0.7 && c < 1) angle = 0.45 * easeInOut((c - 0.7) / 0.3);
        else if (c >= 1 && c < 1.18) angle = 0.45 - 2.45 * easeOut((c - 1) / 0.18);
        else if (c >= 1.18 && c < 1.55) angle = -2;
        else if (c >= 1.55 && c < 2.3) angle = -2 * (1 - easeInOut((c - 1.55) / 0.75));
        if (c >= 1 && c < 1.75) trail = c < 1.18 ? (c - 1) / 0.18 : 1 - (c - 1.18) / 0.57;
        if (glint >= 0) self.flash = 0.35 * Math.sin(Math.PI * glint);
      }
      prev = f.fullT;
      pivot.rotation.z = angle;
      gleam.visible = glint >= 0;
      if (glint >= 0) {
        gleam.position.y = -0.25 + glint * 1.2;
        gleamMat.opacity = Math.sin(Math.PI * glint);
      }
      arcMat.opacity = trail * 0.3;
    },
  );
});

/* ---------- planet: land, sea and ice caps; grows rings with rocks in them, and two moons ---------- */

const planet = def("planet", "Planet", 0xffab85, (color) => {
  const bin = new Bin();
  const root = new Group();
  // One ball, sorted face by face into ice, land and sea.
  const ball = tris(new IcosahedronGeometry(0.68, 3));
  const sea: number[] = [];
  const land: number[] = [];
  const ice: number[] = [];
  for (let i = 0; i < ball.length; i += 9) {
    const x = (ball[i] + ball[i + 3] + ball[i + 6]) / 3;
    const y = (ball[i + 1] + ball[i + 4] + ball[i + 7]) / 3;
    const z = (ball[i + 2] + ball[i + 5] + ball[i + 8]) / 3;
    const n = Math.sin(x * 5.3 + 1.3) * Math.cos(y * 4.4 + 0.4) + 0.7 * Math.sin(z * 5.9 + x * 2.2 + 2.1);
    const dest = Math.abs(y) > 0.53 ? ice : n > 0.25 ? land : sea;
    for (let k = 0; k < 9; k++) dest.push(ball[i + k]);
  }
  const seaPart = makeFillable(new Float32Array(sea), color);
  const landPart = makeFillable(new Float32Array(land), 0xe06a4a);
  const icePart = makeFillable(new Float32Array(ice), CREAM);
  const globe = new Group();
  globe.rotation.z = 0.2;
  globe.add(seaPart.group, landPart.group, icePart.group);
  root.add(globe);

  const ringMat = bin.add(lightMaterial(color));
  const rings = new Group();
  const inner = new Mesh(bin.add(new RingGeometry(0.9, 1.04, 64)), ringMat);
  const outer = new Mesh(bin.add(new RingGeometry(1.1, 1.28, 64)), ringMat);
  inner.rotation.x = outer.rotation.x = Math.PI / 2;
  rings.add(inner, outer);
  const rockGeo = bin.add(new IcosahedronGeometry(0.035, 0));
  const rockMat = bin.add(new MeshStandardMaterial({ color: 0xffd9c2, flatShading: true, roughness: 0.8 }));
  const rocks = Array.from({ length: 12 }, (_, i) => {
    const m = new Mesh(rockGeo, rockMat);
    m.userData.r = 0.95 + ((i * 53) % 30) / 100;
    m.userData.a = (i / 12) * TAU;
    rings.add(m);
    return m;
  });
  const tilt = new Group();
  tilt.rotation.set(0.22, 0, 0.36);
  tilt.add(rings);
  root.add(tilt);

  const moonMat = bin.add(new MeshStandardMaterial({ color: 0xece6ff, flatShading: true, roughness: 0.7 }));
  const moon = new Mesh(bin.add(new IcosahedronGeometry(0.13, 1)), moonMat);
  const moonlet = new Mesh(bin.add(new IcosahedronGeometry(0.07, 0)), moonMat);
  moon.visible = moonlet.visible = false;
  const orbit = new Group();
  orbit.rotation.z = -0.3;
  orbit.add(moon, moonlet);
  root.add(orbit);

  let prev = -1;
  return assemble(root, [{ part: seaPart }, { part: landPart }, { part: icePart }], bin, (f) => {
    const on = f.fullT >= 0;
    if (on && !f.calm && hit(prev, f.fullT, 0.02)) f.cue("planet.ring");
    prev = f.fullT;
    const T = on && f.calm ? 9 : f.fullT;
    const r = on ? easeOut(seg(T, 0, 1)) : 0;
    rings.scale.setScalar(Math.max(0.001, r));
    rings.visible = r > 0.01;
    ringMat.opacity = 0.45 * r;
    const time = f.calm ? 0 : Math.max(0, f.fullT);
    rocks.forEach((m) => {
      const a = (m.userData.a as number) + time * 0.5;
      m.position.set(Math.cos(a) * (m.userData.r as number), 0, Math.sin(a) * (m.userData.r as number));
    });
    const grow = on ? easeOut(seg(T, 0.5, 1.3)) : 0;
    moon.visible = moonlet.visible = grow > 0.01;
    moon.scale.setScalar(Math.max(0.001, grow));
    moonlet.scale.setScalar(Math.max(0.001, grow));
    moon.position.set(Math.cos(0.8 + time * 1.1) * 1.44, 0, Math.sin(0.8 + time * 1.1) * 1.44);
    moonlet.position.set(Math.cos(3.4 - time * 1.7) * 1.02, 0.25, Math.sin(3.4 - time * 1.7) * 1.02);
    if (on && !f.calm) globe.rotation.y = f.fullT * 0.3;
  });
});

export const OBJECTS: ObjectDef[] = [heart, flask, rocket, chest, crystal, sword, planet];
