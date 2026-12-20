// 3D head for the EEG figure: the "Infinite" head scan by Lee Perry-Smith
// (CC BY 3.0, via the three.js examples), cropped under the neck, centred and
// quantised into public/models/eeg-head.bin. Model space: x towards the
// subject's left, y up, z towards the face; about [-1, 1] on y.
//
// Everything else is computed here once, from the mesh: vertex normals, the
// 19 electrodes of the 10-20 system and the lines of the cap (both found by
// casting rays from the centre of the skull), points spread over the skin,
// contour slices, and lighter meshes for the faceted drawings.

export type Vec3 = [number, number, number];

export interface SurfacePoint {
  p: Vec3;
  n: Vec3;
}

export interface Mesh {
  pos: Float32Array;
  nor: Float32Array;
  tri: Uint32Array;
}

export interface HeadModel extends Mesh {
  electrodes: (SurfacePoint & { name: string })[];
  capLines: SurfacePoint[][];
}

const QUANT = 32767 / 1.25;
/** Centre of the skull, on the plane through the nasion and the ears. */
export const CENTER: Vec3 = [0, 0.15, -0.03];
/** The cap covers what is seen from CENTER above this elevation. */
const CAP_SIN = Math.sin((12 * Math.PI) / 180);

const DEG = Math.PI / 180;

/** Direction from CENTER: `polar` from the top, `azimuth` from the face towards the subject's left. */
const direction = (polar: number, azimuth: number): Vec3 => [
  Math.sin(polar * DEG) * Math.sin(azimuth * DEG),
  Math.cos(polar * DEG),
  Math.sin(polar * DEG) * Math.cos(azimuth * DEG),
];

/** 10-20 electrodes, as polar and azimuth angles on a sphere (odd numbers on the left). */
const TEN_TWENTY: [string, number, number][] = [
  ['Fp1', 72, 18], ['Fp2', 72, -18],
  ['F7', 72, 54], ['F3', 50, 39], ['Fz', 36, 0], ['F4', 50, -39], ['F8', 72, -54],
  ['T3', 72, 90], ['C3', 36, 90], ['Cz', 0, 0], ['C4', 36, -90], ['T4', 72, -90],
  ['T5', 72, 126], ['P3', 50, 141], ['Pz', 36, 180], ['P4', 50, -141], ['T6', 72, -126],
  ['O1', 72, 162], ['O2', 72, -162],
];

/** True for a point of the scalp under the cap. */
export function inCap([x, y, z]: Vec3): boolean {
  const dx = x - CENTER[0];
  const dy = y - CENTER[1];
  const dz = z - CENTER[2];
  return dy / Math.hypot(dx, dy, dz) > CAP_SIN;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const vert = (pos: Float32Array, i: number): Vec3 => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];

/** Area-weighted vertex normals, facing out. */
export function vertexNormals(pos: Float32Array, tri: Uint32Array): Float32Array {
  const nor = new Float32Array(pos.length);
  for (let k = 0; k < tri.length; k += 3) {
    const a = vert(pos, tri[k]);
    const n = cross(sub(vert(pos, tri[k + 1]), a), sub(vert(pos, tri[k + 2]), a));
    for (let j = 0; j < 3; j++) {
      const v = tri[k + j] * 3;
      nor[v] += n[0];
      nor[v + 1] += n[1];
      nor[v + 2] += n[2];
    }
  }
  for (let v = 0; v < nor.length; v += 3) {
    const l = Math.hypot(nor[v], nor[v + 1], nor[v + 2]) || 1;
    nor[v] /= l;
    nor[v + 1] /= l;
    nor[v + 2] /= l;
  }
  return nor;
}

/** First surface point hit by a ray from CENTER, or null. */
function cast(mesh: Mesh, dir: Vec3): SurfacePoint | null {
  const { pos, tri } = mesh;
  let best = Infinity;
  let hit: SurfacePoint | null = null;
  for (let k = 0; k < tri.length; k += 3) {
    const a = vert(pos, tri[k]);
    const e1 = sub(vert(pos, tri[k + 1]), a);
    const e2 = sub(vert(pos, tri[k + 2]), a);
    const h = cross(dir, e2);
    const det = dot(e1, h);
    if (Math.abs(det) < 1e-9) continue;
    const f = 1 / det;
    const s = sub(CENTER, a);
    const u = f * dot(s, h);
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1);
    const v = f * dot(dir, q);
    if (v < 0 || u + v > 1) continue;
    const t = f * dot(e2, q);
    if (t > 1e-4 && t < best) {
      best = t;
      let n = unit(cross(e1, e2));
      if (dot(n, dir) < 0) n = [-n[0], -n[1], -n[2]];
      hit = { p: [CENTER[0] + dir[0] * t, CENTER[1] + dir[1] * t, CENTER[2] + dir[2] * t], n };
    }
  }
  return hit;
}

/** Surface points along directions from CENTER, nudged outwards so they sit on the skin. */
function trace(mesh: Mesh, dirs: Vec3[]): SurfacePoint[] {
  const out: SurfacePoint[] = [];
  for (const d of dirs) {
    const h = cast(mesh, unit(d));
    if (h) out.push({ p: [h.p[0] + h.n[0] * 0.012, h.p[1] + h.n[1] * 0.012, h.p[2] + h.n[2] * 0.012], n: h.n });
  }
  return out;
}

const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** The cap: two rings and four great circles over the skull, through the electrodes. */
function capDirections(): Vec3[][] {
  const ring = (polar: number) => range(72).map((f) => direction(polar, f * 360));
  const arc = (azimuth: number) => range(48).map((f) => direction(-72 + f * 144, azimuth));
  return [ring(72), ring(36), arc(0), arc(90), arc(39), arc(-39)];
}

/** The head from the bytes of eeg-head.bin, with its electrodes and cap lines (slow: casts many rays). */
export function parseHead(buf: ArrayBuffer): HeadModel {
  const view = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'HEAD') throw new Error('eeg-head.bin: bad file');
  const nv = view.getUint32(4, true);
  const nt = view.getUint32(8, true);
  const q = new Int16Array(buf, 12, nv * 3);
  const pos = Float32Array.from(q, (v) => v / QUANT);
  const at = (12 + nv * 6 + 3) & ~3;
  const tri = Uint32Array.from(new Uint16Array(buf, at, nt * 3));
  // Make every face wind outwards (normals pointing away from the skull).
  let outward = 0;
  for (let k = 0; k < tri.length; k += 3) {
    const a = vert(pos, tri[k]);
    outward += dot(cross(sub(vert(pos, tri[k + 1]), a), sub(vert(pos, tri[k + 2]), a)), sub(a, CENTER));
  }
  if (outward < 0) {
    for (let k = 0; k < tri.length; k += 3) [tri[k + 1], tri[k + 2]] = [tri[k + 2], tri[k + 1]];
  }
  const nor = vertexNormals(pos, tri);
  const mesh = { pos, tri, nor };
  const electrodes = TEN_TWENTY.flatMap(([name, polar, azimuth]) =>
    trace(mesh, [direction(polar, azimuth)]).map((s) => ({ ...s, name })),
  );
  const capLines = capDirections().map((dirs) => trace(mesh, dirs));
  return { ...mesh, electrodes, capLines };
}

let pending: Promise<HeadModel> | null = null;

/** The full head, downloaded and prepared once (comparison page only: the site uses the baked file). */
export function loadHead(): Promise<HeadModel> {
  pending ??= (async () => parseHead(await (await fetch('/models/eeg-head.bin')).arrayBuffer()))();
  return pending;
}

/** Seeded random numbers (mulberry32). */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` points spread evenly over the skin, with their normals. */
export function scatter(mesh: Mesh, count: number): SurfacePoint[] {
  const { pos, tri, nor } = mesh;
  const areas: number[] = [];
  let total = 0;
  for (let k = 0; k < tri.length; k += 3) {
    const a = vert(pos, tri[k]);
    total += Math.hypot(...cross(sub(vert(pos, tri[k + 1]), a), sub(vert(pos, tri[k + 2]), a))) / 2;
    areas.push(total);
  }
  const r = random(20);
  const out: SurfacePoint[] = [];
  for (let i = 0; i < count; i++) {
    const target = r() * total;
    let lo = 0;
    let hi = areas.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (areas[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    let u = r();
    let v = r();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const p: Vec3 = [0, 0, 0];
    const n: Vec3 = [0, 0, 0];
    const w = [1 - u - v, u, v];
    for (let j = 0; j < 3; j++) {
      const idx = tri[lo * 3 + j] * 3;
      for (let c = 0; c < 3; c++) {
        p[c] += pos[idx + c] * w[j];
        n[c] += nor[idx + c] * w[j];
      }
    }
    out.push({ p, n: unit(n) });
  }
  return out;
}

/** A contour segment: two points and the normal of the skin there. */
export interface Segment {
  a: Vec3;
  b: Vec3;
  n: Vec3;
}

/** Where planes `axis = level` cut the skin, as segments. */
export function slice(mesh: Mesh, axis: 0 | 1 | 2, levels: number[]): Segment[] {
  const { pos, tri, nor } = mesh;
  const out: Segment[] = [];
  for (let k = 0; k < tri.length; k += 3) {
    const v = [tri[k], tri[k + 1], tri[k + 2]];
    const c = v.map((i) => pos[i * 3 + axis]);
    const lo = Math.min(...c);
    const hi = Math.max(...c);
    for (const level of levels) {
      if (level < lo || level >= hi) continue;
      const pts: Vec3[] = [];
      const ns: Vec3[] = [];
      for (let j = 0; j < 3; j++) {
        const i0 = v[j];
        const i1 = v[(j + 1) % 3];
        const c0 = c[j];
        const c1 = c[(j + 1) % 3];
        if ((c0 < level) === (c1 < level)) continue;
        const f = (level - c0) / (c1 - c0);
        pts.push([0, 1, 2].map((d) => pos[i0 * 3 + d] + (pos[i1 * 3 + d] - pos[i0 * 3 + d]) * f) as Vec3);
        ns.push([0, 1, 2].map((d) => nor[i0 * 3 + d] + (nor[i1 * 3 + d] - nor[i0 * 3 + d]) * f) as Vec3);
      }
      if (pts.length === 2) {
        out.push({ a: pts[0], b: pts[1], n: unit([ns[0][0] + ns[1][0], ns[0][1] + ns[1][1], ns[0][2] + ns[1][2]]) });
      }
    }
  }
  return out;
}

/**
 * A lighter mesh: vertices merged on a grid (vertex clustering). `cell` is the
 * grid size in model units, either one for the whole head or one per vertex;
 * vertices on grids of different sizes are never merged together.
 */
export function simplify(mesh: Mesh, cell: number | ((vertex: number) => number)): Mesh {
  const { pos, tri } = mesh;
  const cellOf = typeof cell === 'number' ? () => cell : cell;
  const index = new Map<string, number>();
  const sums: number[] = [];
  const counts: number[] = [];
  const remap = new Uint32Array(pos.length / 3);
  for (let i = 0; i < pos.length / 3; i++) {
    const c = cellOf(i);
    const key = `${c}:${Math.floor(pos[i * 3] / c)},${Math.floor(pos[i * 3 + 1] / c)},${Math.floor(pos[i * 3 + 2] / c)}`;
    let id = index.get(key);
    if (id === undefined) {
      id = counts.length;
      index.set(key, id);
      counts.push(0);
      sums.push(0, 0, 0);
    }
    counts[id]++;
    sums[id * 3] += pos[i * 3];
    sums[id * 3 + 1] += pos[i * 3 + 1];
    sums[id * 3 + 2] += pos[i * 3 + 2];
    remap[i] = id;
  }
  const out = new Float32Array(sums.length);
  for (let id = 0; id < counts.length; id++) {
    for (let c = 0; c < 3; c++) out[id * 3 + c] = sums[id * 3 + c] / counts[id];
  }
  const seen = new Set<string>();
  const faces: number[] = [];
  for (let k = 0; k < tri.length; k += 3) {
    const a = remap[tri[k]];
    const b = remap[tri[k + 1]];
    const c = remap[tri[k + 2]];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    faces.push(a, b, c);
  }
  const t = Uint32Array.from(faces);
  return { pos: out, tri: t, nor: vertexNormals(out, t) };
}

// ---------------------------------------------------------------------------
// The cap as an object worn over the head: straps between neighbouring
// electrodes (a net, like a real EEG cap), a fabric shell just above the scalp,
// and the back of the neck, where the cables meet.

/** Straps of the net, between neighbouring 10-20 electrodes. */
const NET: [string, string][] = [
  // Outer ring, above the brows and the ears.
  ['Fp1', 'Fp2'], ['Fp2', 'F8'], ['F8', 'T4'], ['T4', 'T6'], ['T6', 'O2'],
  ['O2', 'O1'], ['O1', 'T5'], ['T5', 'T3'], ['T3', 'F7'], ['F7', 'Fp1'],
  // Front to back.
  ['Fp1', 'F3'], ['F3', 'C3'], ['C3', 'P3'], ['P3', 'O1'],
  ['Fp2', 'F4'], ['F4', 'C4'], ['C4', 'P4'], ['P4', 'O2'],
  ['Fp1', 'Fz'], ['Fp2', 'Fz'], ['Fz', 'Cz'], ['Cz', 'Pz'], ['Pz', 'O1'], ['Pz', 'O2'],
  // Ear to ear.
  ['F7', 'F3'], ['F3', 'Fz'], ['Fz', 'F4'], ['F4', 'F8'],
  ['T3', 'C3'], ['C3', 'Cz'], ['Cz', 'C4'], ['C4', 'T4'],
  ['T5', 'P3'], ['P3', 'Pz'], ['Pz', 'P4'], ['P4', 'T6'],
];

/** The part of a mesh above `y`, so rays cast over the skull test fewer faces. */
function above(mesh: Mesh, y: number): Mesh {
  const keep: number[] = [];
  for (let k = 0; k < mesh.tri.length; k += 3) {
    if (Math.max(mesh.pos[mesh.tri[k] * 3 + 1], mesh.pos[mesh.tri[k + 1] * 3 + 1], mesh.pos[mesh.tri[k + 2] * 3 + 1]) > y) {
      keep.push(mesh.tri[k], mesh.tri[k + 1], mesh.tri[k + 2]);
    }
  }
  return { pos: mesh.pos, nor: mesh.nor, tri: Uint32Array.from(keep) };
}

const nets = new WeakMap<HeadModel, SurfacePoint[][]>();

/** Straps of the net, as lines on the scalp, built once per model. */
export function capNet(model: HeadModel): SurfacePoint[][] {
  let net = nets.get(model);
  if (!net) {
    const top = above(model, 0.05);
    const byName = new Map(model.electrodes.map((e) => [e.name, unit(sub(e.p, CENTER))]));
    net = NET.flatMap(([a, b]) => {
      const da = byName.get(a);
      const db = byName.get(b);
      if (!da || !db) return [];
      const dirs = range(14).map((f): Vec3 => [
        da[0] * (1 - f) + db[0] * f,
        da[1] * (1 - f) + db[1] * f,
        da[2] * (1 - f) + db[2] * f,
      ]);
      return [trace(top, dirs)];
    });
    nets.set(model, net);
  }
  return net;
}

/** The fabric of the cap: the scalp's faces under the cap lifted by `lift`, and its hem, a smooth ring along its edge. */
export function capShell(model: HeadModel, lift: number): Mesh & { hem: SurfacePoint[] } {
  const { pos, nor, tri } = model;
  const faces: number[] = [];
  for (let k = 0; k < tri.length; k += 3) {
    if ([0, 1, 2].every((j) => inCap(vert(pos, tri[k + j])))) faces.push(tri[k], tri[k + 1], tri[k + 2]);
  }
  const lifted = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i++) lifted[i] = pos[i] + nor[i] * lift;
  const hem = trace(above(model, -0.2), range(96).map((f) => direction(77, f * 360))).map((s) => ({
    p: [s.p[0] + s.n[0] * (lift - 0.012), s.p[1] + s.n[1] * (lift - 0.012), s.p[2] + s.n[2] * (lift - 0.012)] as Vec3,
    n: s.n,
  }));
  return { pos: lifted, nor, tri: Uint32Array.from(faces), hem };
}

/** The back of the neck, where the cables of the cap are gathered. */
export function nape(model: HeadModel): SurfacePoint | null {
  return trace(model, [direction(128, 180)])[0] ?? null;
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * How much detail each vertex needs, from 0 to 1: the face (brows to chin),
 * the ears, and wherever the skin bends sharply (nostrils, lips, eyelids).
 */
export function detailOf(mesh: Mesh): Float32Array {
  const { pos, nor, tri } = mesh;
  const n = pos.length / 3;
  // Sharpness: how far a vertex's normal turns from its neighbours'.
  const bend = new Float32Array(n);
  for (let k = 0; k < tri.length; k += 3) {
    for (let j = 0; j < 3; j++) {
      const a = tri[k + j];
      const b = tri[k + ((j + 1) % 3)];
      const d = 1 - (nor[a * 3] * nor[b * 3] + nor[a * 3 + 1] * nor[b * 3 + 1] + nor[a * 3 + 2] * nor[b * 3 + 2]);
      if (d > bend[a]) bend[a] = d;
      if (d > bend[b]) bend[b] = d;
    }
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    // Facing forward from the middle of the head, between the brows and the chin.
    const front = z / (Math.hypot(x, z) || 1);
    const face = smooth(0.35, 0.7, front) * smooth(-0.8, -0.62, y) * (1 - smooth(0.32, 0.48, y));
    const ear = Math.max(
      ...[-1, 1].map((side) => 1 - smooth(0.1, 0.2, Math.hypot(x - side * 0.62, y - 0.08, z + 0.1))),
    );
    out[i] = Math.max(face, ear, smooth(0.04, 0.12, bend[i]));
  }
  return out;
}

/**
 * Facet sizes of the faceted head, in model units (larger is coarser): finer
 * where it needs detail (face, ears, sharp folds), coarse on the skull and neck.
 */
export const FACETS = { fine: 0.05, mid: 0.08, coarse: 0.13 };

/** The faceted head: the scan simplified, more finely where detail matters. */
export function adaptiveMesh(model: HeadModel): Mesh {
  const detail = detailOf(model);
  return simplify(model, (i) => (detail[i] > 0.6 ? FACETS.fine : detail[i] > 0.25 ? FACETS.mid : FACETS.coarse));
}
