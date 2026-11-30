import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  EdgesGeometry,
  Euler,
  Group,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Texture,
} from "three";

export const LILAC = 0xb4a5ff;

/* ---------- small maths ---------- */

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 to 1 as t goes from a to b. */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const backOut = (x: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};

/* ---------- geometry helpers ---------- */

export function place(o: {
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: number | [number, number, number];
}): Matrix4 {
  const s = o.scale ?? 1;
  return new Matrix4().compose(
    new Vector3(...(o.pos ?? [0, 0, 0])),
    new Quaternion().setFromEuler(new Euler(...(o.rot ?? [0, 0, 0]))),
    typeof s === "number" ? new Vector3(s, s, s) : new Vector3(...s),
  );
}

/** Move raw triangle positions in place. */
export function xf(positions: Float32Array, m: Matrix4): Float32Array {
  const v = new Vector3();
  for (let i = 0; i < positions.length; i += 3) {
    v.set(positions[i], positions[i + 1], positions[i + 2]).applyMatrix4(m);
    positions[i] = v.x;
    positions[i + 1] = v.y;
    positions[i + 2] = v.z;
  }
  return positions;
}

/** Flatten a geometry to raw triangle positions (and free it). */
export function tris(geo: BufferGeometry, m?: Matrix4): Float32Array {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  const out = new Float32Array(flat.getAttribute("position").array);
  if (flat !== geo) flat.dispose();
  geo.dispose();
  return m ? xf(out, m) : out;
}

export function merge(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/* ---------- disposal ---------- */

export class Bin {
  private items: { dispose(): void }[] = [];
  add<T extends { dispose(): void }>(item: T): T {
    this.items.push(item);
    return item;
  }
  empty() {
    this.items.forEach((i) => i.dispose());
    this.items = [];
  }
}

/* ---------- light effects ---------- */

let fade: Texture | null = null;
/** White that is opaque at v = 0 and gone at v = 1. Shared, never disposed. */
export function fadeTexture(): Texture {
  if (fade) return fade;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(1, "rgba(255,255,255,1)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 64);
  fade = new CanvasTexture(c);
  fade.colorSpace = SRGBColorSpace;
  return fade;
}

export function lightMaterial(color: number, map?: Texture): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color,
    map,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    fog: false,
  });
}

/* ---------- the fillable mesh ---------- */

export interface Fillable {
  group: Group;
  faces: number;
  /** Colour faces from the bottom up; returns how many are now filled. */
  setFill: (progress: number) => number;
  /** Colour exactly the lowest n faces. */
  setCount: (n: number) => void;
  /** Height and area of each face, lowest first. */
  ys: Float32Array;
  areas: Float32Array;
  solid: MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Fill several differently coloured parts as one object: faces colour in from the
 * ground up across all of them, by total surface. `dy` is how far a part's group
 * sits above its own origin.
 */
export function fillTogether(entries: { part: Fillable; dy?: number }[]): (progress: number) => number {
  const all: { y: number; area: number; owner: number }[] = [];
  entries.forEach((e, owner) => {
    for (let i = 0; i < e.part.faces; i++) {
      all.push({ y: e.part.ys[i] + (e.dy ?? 0), area: e.part.areas[i], owner });
    }
  });
  all.sort((a, b) => a.y - b.y);
  // For each part: the running total at which each of its faces gets coloured.
  const thresholds = entries.map(() => [] as number[]);
  let total = 0;
  for (const face of all) {
    total += face.area;
    thresholds[face.owner].push(total);
  }
  return (progress) => {
    const level = progress * total;
    let filled = 0;
    entries.forEach((e, owner) => {
      const th = thresholds[owner];
      let n: number;
      if (progress <= 0) n = 0;
      else if (progress >= 1) n = th.length;
      else {
        let a = 0;
        let b = th.length;
        while (a < b) {
          const mid = (a + b) >> 1;
          if (th[mid] <= level) a = mid + 1;
          else b = mid;
        }
        n = a;
      }
      e.part.setCount(n);
      filled += n;
    });
    return filled;
  };
}

/**
 * A mesh drawn the way it looks in edit mode (edges and vertex dots), whose faces
 * can be coloured in from the bottom up by surface area.
 */
export function makeFillable(positions: Float32Array, color: number): Fillable {
  const triCount = positions.length / 9;
  const order = Array.from({ length: triCount }, (_, i) => i).sort(
    (a, b) =>
      positions[a * 9 + 1] + positions[a * 9 + 4] + positions[a * 9 + 7] -
      (positions[b * 9 + 1] + positions[b * 9 + 4] + positions[b * 9 + 7]),
  );
  const sorted = new Float32Array(positions.length);
  order.forEach((from, to) => sorted.set(positions.subarray(from * 9, from * 9 + 9), to * 9));

  const solidGeo = new BufferGeometry();
  solidGeo.setAttribute("position", new BufferAttribute(sorted, 3));
  solidGeo.computeVertexNormals();
  solidGeo.setDrawRange(0, 0);

  const ab = new Vector3();
  const ac = new Vector3();
  const cumulative: number[] = [];
  const ys = new Float32Array(triCount);
  const areas = new Float32Array(triCount);
  let area = 0;
  for (let i = 0; i < sorted.length; i += 9) {
    ab.set(sorted[i + 3] - sorted[i], sorted[i + 4] - sorted[i + 1], sorted[i + 5] - sorted[i + 2]);
    ac.set(sorted[i + 6] - sorted[i], sorted[i + 7] - sorted[i + 1], sorted[i + 8] - sorted[i + 2]);
    const a = ab.cross(ac).length() / 2;
    ys[i / 9] = (sorted[i + 1] + sorted[i + 4] + sorted[i + 7]) / 3;
    areas[i / 9] = a;
    area += a;
    cumulative.push(area);
  }

  // Flat neighbours share no visible edge, so quads read as quads.
  const edgeGeo = new EdgesGeometry(solidGeo, 1);

  const seen = new Set<string>();
  const dots: number[] = [];
  for (let i = 0; i < sorted.length; i += 3) {
    const key = `${sorted[i].toFixed(3)},${sorted[i + 1].toFixed(3)},${sorted[i + 2].toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    dots.push(sorted[i], sorted[i + 1], sorted[i + 2]);
  }
  const dotGeo = new BufferGeometry();
  dotGeo.setAttribute("position", new BufferAttribute(new Float32Array(dots), 3));

  const solid = new MeshStandardMaterial({
    color: new Color(color),
    emissive: new Color(color),
    emissiveIntensity: 0.16,
    flatShading: true,
    roughness: 0.5,
    metalness: 0,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const edgeMat = new LineBasicMaterial({ color: LILAC, transparent: true, opacity: 0.62 });
  const dotMat = new PointsMaterial({ color: 0xece6ff, size: 2.6, sizeAttenuation: false });

  const group = new Group();
  group.add(new Mesh(solidGeo, solid), new LineSegments(edgeGeo, edgeMat), new Points(dotGeo, dotMat));

  const setFill = (progress: number) => {
    let n: number;
    if (progress <= 0) n = 0;
    else if (progress >= 1) n = triCount;
    else {
      const level = progress * area;
      let a = 0;
      let b = triCount;
      while (a < b) {
        const mid = (a + b) >> 1;
        if (cumulative[mid] <= level) a = mid + 1;
        else b = mid;
      }
      n = a;
    }
    solidGeo.setDrawRange(0, n * 3);
    return n;
  };

  const setCount = (n: number) => solidGeo.setDrawRange(0, Math.max(0, Math.min(triCount, n)) * 3);

  const disposables: (BufferGeometry | Material)[] = [solidGeo, edgeGeo, dotGeo, solid, edgeMat, dotMat];
  return {
    group,
    faces: triCount,
    setFill,
    setCount,
    ys,
    areas,
    solid,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
