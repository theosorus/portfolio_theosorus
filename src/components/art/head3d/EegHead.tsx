import { useEffect, useRef } from 'react';
import type { SurfacePoint, Vec3 } from './model';

// The head of FIG. 5 (Career): a faceted head scan turning slowly, wearing an
// EEG cap made of straps, electrodes as small cylinders and cables to the nape.
// Everything is read from public/models/eeg-head-mesh.bin, baked beforehand by
// scripts/bake-eeg-head.mjs, so nothing heavy runs in the browser.
//
// Each frame: the facets facing the viewer go into a depth buffer, then only the
// edges that nothing hides are drawn (four strokes in all, by light), then the
// cap, tested against the same depth buffer.

/** Electrodes lit in turn when no `active` one is given. */
const CYCLE = ['Fp1', 'F3', 'C3', 'P3', 'O1', 'Fp2', 'F4', 'C4', 'P4', 'O2', 'Fz', 'Cz'];
const SPIN = 0.45;
const REST_YAW = 0.7;
const PITCH = 0.22;
/** Frames per second: the turn is slow, so this is plenty. */
const FPS = 30;
/** How far behind the visible surface a point may be and still be drawn, in model units. */
const EPS = 0.025;
/** The depth buffer is half the size of the canvas: plenty to tell what is hidden, four times fewer pixels. */
const DEPTH_SCALE = 0.5;
/**
 * Edges fade in and out instead of popping: each frame an edge's opacity moves
 * this share of the way to its target. Rotating the head flips edges between
 * hidden and visible all the time (the depth test is coarse), and a hard
 * on/off at 30 fps reads as flicker.
 */
const FADE = 0.35;
/** Opacity steps edges are grouped into, one stroke each. */
const LEVELS = 8;
const MAX_ALPHA = 0.85;
const STRAP_LIFT = 0.022;
const STRAP_HALF = 0.016;
const ELECTRODE_R = 0.042;
const ELECTRODE_H = 0.055;
const LIGHT: Vec3 = (() => {
  const l: Vec3 = [-0.5, 0.55, 0.67];
  const n = Math.hypot(...l);
  return [l[0] / n, l[1] / n, l[2] / n];
})();

const add = (a: Vec3, b: Vec3, f = 1): Vec3 => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

interface Baked {
  pos: Float32Array;
  tri: Uint16Array;
  /** Normal of each face, in model space. */
  faceNormals: Float32Array;
  /** Each edge once: its two vertices and the faces on either side (the second may be missing: -1). */
  edges: Int32Array;
  electrodes: (SurfacePoint & { name: string })[];
  straps: SurfacePoint[][];
  nape: SurfacePoint | null;
}

let pending: Promise<Baked> | null = null;

/** Reads the baked head once; shared by every figure that shows it. */
function loadBaked(): Promise<Baked> {
  pending ??= (async () => {
    const buf = await (await fetch('/models/eeg-head-mesh.bin')).arrayBuffer();
    const view = new DataView(buf);
    if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'HEDB') throw new Error('eeg-head-mesh.bin: bad file');
    const jsonLength = view.getUint32(4, true);
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jsonLength))) as {
      vertices: number;
      faces: number;
      electrodes: string[];
      straps: number[];
      nape: boolean;
    };
    const QUANT = 32767 / 1.25;
    let at = (8 + jsonLength + 3) & ~3;
    const int16 = (count: number) => {
      const v = new Int16Array(buf, at, count);
      at = (at + count * 2 + 3) & ~3;
      return v;
    };
    const pos = Float32Array.from(int16(header.vertices * 3), (v) => v / QUANT);
    const tri = new Uint16Array(buf, at, header.faces * 3);
    at = (at + header.faces * 6 + 3) & ~3;
    const readPoints = (count: number): SurfacePoint[] => {
      const v = int16(count * 6);
      return Array.from({ length: count }, (_, i) => ({
        p: [v[i * 6] / QUANT, v[i * 6 + 1] / QUANT, v[i * 6 + 2] / QUANT],
        n: unit([v[i * 6 + 3], v[i * 6 + 4], v[i * 6 + 5]]),
      }));
    };
    const electrodes = readPoints(header.electrodes.length).map((s, i) => ({ ...s, name: header.electrodes[i] }));
    const all = readPoints(header.straps.reduce((a, b) => a + b, 0));
    let from = 0;
    const straps = header.straps.map((n) => all.slice(from, (from += n)));
    const nape = header.nape ? readPoints(1)[0] : null;

    const faceNormals = new Float32Array(tri.length);
    const owners = new Map<number, number[]>();
    for (let f = 0; f < tri.length / 3; f++) {
      const a = tri[f * 3];
      const b = tri[f * 3 + 1];
      const c = tri[f * 3 + 2];
      const pa: Vec3 = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]];
      const n = unit(cross(sub([pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]], pa), sub([pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]], pa)));
      faceNormals.set(n, f * 3);
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        const key = u < v ? u * 65536 + v : v * 65536 + u;
        const list = owners.get(key);
        if (list) list.push(f);
        else owners.set(key, [f]);
      }
    }
    const edges = new Int32Array(owners.size * 4);
    let e = 0;
    for (const [key, faces] of owners) {
      edges[e++] = Math.floor(key / 65536);
      edges[e++] = key % 65536;
      edges[e++] = faces[0];
      edges[e++] = faces[1] ?? -1;
    }
    return { pos, tri, faceNormals, edges, electrodes, straps, nape };
  })();
  return pending;
}

/** Convex hull of 2D points (monotone chain), for the outline of a cylinder. */
function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const q of p) {
    while (lower.length >= 2 && turn(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: [number, number][] = [];
  for (const q of p.reverse()) {
    while (upper.length >= 2 && turn(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

interface EegHeadProps {
  /** Electrode to light up; without it, they light up in turn. */
  active?: string | null;
  className?: string;
}

const EegHead = ({ active, className = '' }: EegHeadProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cs = getComputedStyle(canvas);
    const color = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    const ink = color('--art-stroke', '#f1f3f8');
    const accent = color('--globe-mark', '#a78bfa');
    const paper = color('--frame', '#021a3b');

    let W = 0;
    let H = 0;
    let raf = 0;
    let visible = false;
    let last = 0;
    let alive = true;
    let data: Baked | null = null;
    // Buffers reused from frame to frame.
    let depth = new Float32Array(0);
    let X = new Float32Array(0);
    let Y = new Float32Array(0);
    let Z = new Float32Array(0);
    let front = new Uint8Array(0);
    let light = new Float32Array(0);
    // Current opacity of every edge, carried over from frame to frame.
    let edgeAlpha = new Float32Array(0);
    const start = performance.now();

    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (!data || !W) return;
      const { pos, tri, faceNormals, edges } = data;
      const t = (now - start) / 1000;
      const yaw = reduced ? REST_YAW : REST_YAW + t * SPIN;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(PITCH);
      const sp = Math.sin(PITCH);
      const scale = Math.min(W, H) * 0.45;
      const ox = W / 2;
      const oy = H / 2 + scale * 0.02;
      const k = scale / 120;

      const rot = (v: Vec3): Vec3 => {
        const x1 = v[0] * cy + v[2] * sy;
        const z1 = -v[0] * sy + v[2] * cy;
        return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
      };
      const proj = (p: Vec3): Vec3 => {
        const [x, y, z] = rot(p);
        return [ox + x * scale, oy - y * scale, z];
      };

      // Vertices to the screen.
      const nv = pos.length / 3;
      if (X.length !== nv) {
        X = new Float32Array(nv);
        Y = new Float32Array(nv);
        Z = new Float32Array(nv);
      }
      for (let i = 0; i < nv; i++) {
        const x = pos[i * 3];
        const y = pos[i * 3 + 1];
        const z = pos[i * 3 + 2];
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        X[i] = ox + x1 * scale;
        Y[i] = oy - (y * cp - z1 * sp) * scale;
        Z[i] = y * sp + z1 * cp;
      }

      // Facets facing the viewer, their light, and the depth buffer.
      const nf = tri.length / 3;
      if (front.length !== nf) {
        front = new Uint8Array(nf);
        light = new Float32Array(nf);
      }
      const dw = Math.ceil(W * DEPTH_SCALE);
      const dh = Math.ceil(H * DEPTH_SCALE);
      const D = DEPTH_SCALE;
      if (depth.length !== dw * dh) depth = new Float32Array(dw * dh);
      depth.fill(-Infinity);
      for (let f = 0; f < nf; f++) {
        const a = tri[f * 3];
        const b = tri[f * 3 + 1];
        const c = tri[f * 3 + 2];
        const area = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
        front[f] = area < 0 ? 1 : 0;
        if (!front[f]) continue;
        const n = rot([faceNormals[f * 3], faceNormals[f * 3 + 1], faceNormals[f * 3 + 2]]);
        light[f] = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        // In depth-buffer pixels.
        const ax = X[a] * D;
        const ay = Y[a] * D;
        const bx = X[b] * D;
        const by = Y[b] * D;
        const qx0 = X[c] * D;
        const qy0 = Y[c] * D;
        const darea = area * D * D;
        const minX = Math.max(0, Math.floor(Math.min(ax, bx, qx0)));
        const maxX = Math.min(dw - 1, Math.ceil(Math.max(ax, bx, qx0)));
        const minY = Math.max(0, Math.floor(Math.min(ay, by, qy0)));
        const maxY = Math.min(dh - 1, Math.ceil(Math.max(ay, by, qy0)));
        const cx = Math.min(dw - 1, Math.max(0, ((ax + bx + qx0) / 3) | 0));
        const cyy = Math.min(dh - 1, Math.max(0, ((ay + by + qy0) / 3) | 0));
        const zc = (Z[a] + Z[b] + Z[c]) / 3;
        if (zc > depth[cyy * dw + cx]) depth[cyy * dw + cx] = zc;
        for (let py = minY; py <= maxY; py++) {
          const qy = py + 0.5;
          for (let px = minX; px <= maxX; px++) {
            const qx = px + 0.5;
            const w0 = (qx0 - bx) * (qy - by) - (qy0 - by) * (qx - bx);
            if (w0 > 0) continue;
            const w1 = (ax - qx0) * (qy - qy0) - (ay - qy0) * (qx - qx0);
            if (w1 > 0) continue;
            const w2 = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
            if (w2 > 0) continue;
            const z = (w0 * Z[a] + w1 * Z[b] + w2 * Z[c]) / darea;
            const i = py * dw + px;
            if (z > depth[i]) depth[i] = z;
          }
        }
      }

      /**
       * True when a projected point is not behind the head. The buffer holds
       * half-resolution samples, so the point is compared with the farthest
       * of the four around it: a point on a slanted facet is then never taken
       * for hidden by its own neighbour, which is what made edges blink.
       */
      const seen = (x: number, y: number, z: number) => {
        const fx = x * D - 0.5;
        const fy = y * D - 0.5;
        const px = Math.floor(fx);
        const py = Math.floor(fy);
        if (px < 0 || py < 0 || px + 1 >= dw || py + 1 >= dh) return true;
        const i = py * dw + px;
        const near = Math.min(depth[i], depth[i + 1], depth[i + dw], depth[i + dw + 1]);
        // Empty samples (-Infinity) are background: nothing hides the point there.
        return near === -Infinity || z >= near - EPS;
      };

      // Edges nothing hides, faded in and out, in a few strokes by opacity.
      const ne = edges.length / 4;
      const settle = edgeAlpha.length !== ne || reduced;
      if (edgeAlpha.length !== ne) edgeAlpha = new Float32Array(ne);
      const buckets = Array.from({ length: LEVELS }, () => new Path2D());
      for (let e = 0; e < ne; e++) {
        const f1 = edges[e * 4 + 2];
        const f2 = edges[e * 4 + 3];
        const l1 = front[f1] ? light[f1] : -1;
        const l2 = f2 >= 0 && front[f2] ? light[f2] : -1;
        const a = edges[e * 4];
        const b = edges[e * 4 + 1];
        let target = 0;
        if ((l1 >= 0 || l2 >= 0) && seen((X[a] + X[b]) / 2, (Y[a] + Y[b]) / 2, (Z[a] + Z[b]) / 2)) {
          target = 0.25 + 0.75 * Math.max(l1, l2);
        }
        const alpha = settle ? target : edgeAlpha[e] + (target - edgeAlpha[e]) * FADE;
        edgeAlpha[e] = alpha;
        if (alpha < 0.05) continue;
        const bucket = Math.min(LEVELS - 1, Math.floor(alpha * LEVELS));
        buckets[bucket].moveTo(X[a], Y[a]);
        buckets[bucket].lineTo(X[b], Y[b]);
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(0.6, 0.75 * k);
      ctx.strokeStyle = ink;
      buckets.forEach((p, i) => {
        ctx.globalAlpha = ((i + 0.5) / LEVELS) * MAX_ALPHA;
        ctx.stroke(p);
      });
      ctx.globalAlpha = 1;

      // Straps of the cap, standing off the scalp, filled so they cover the edges under them.
      ctx.lineWidth = Math.max(0.8, 0.9 * k);
      for (const strap of data.straps) {
        const pts = strap.map((s, i) => {
          const next = strap[Math.min(strap.length - 1, i + 1)];
          const prev = strap[Math.max(0, i - 1)];
          const side = unit(cross(sub(next.p, prev.p), s.n));
          const c = add(s.p, s.n, STRAP_LIFT);
          return { c: proj(c), l: proj(add(c, side, STRAP_HALF)), r: proj(add(c, side, -STRAP_HALF)) };
        });
        let run: typeof pts = [];
        const flush = () => {
          if (run.length >= 2) {
            ctx.beginPath();
            run.forEach((q, i) => (i ? ctx.lineTo(q.l[0], q.l[1]) : ctx.moveTo(q.l[0], q.l[1])));
            for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i].r[0], run[i].r[1]);
            ctx.closePath();
            ctx.fillStyle = paper;
            ctx.fill();
            ctx.strokeStyle = accent;
            ctx.stroke();
          }
          run = [];
        };
        for (const q of pts) {
          if (seen(q.c[0], q.c[1], q.c[2])) run.push(q);
          else flush();
        }
        flush();
      }

      const lit = activeRef.current ?? CYCLE[Math.floor(t / 1.4) % CYCLE.length];
      const pulse = reduced ? 0.5 : (t % 1.4) / 1.4;

      // Cables: from each recorded electrode, out and down the back of the head, to the nape.
      if (data.nape) {
        const end = add(data.nape.p, data.nape.n, 0.05);
        const p2 = add(end, add(data.nape.n, [0, 0.9, 0], 1), 0.32);
        const cables = new Path2D();
        for (const e of data.electrodes) {
          if (!CYCLE.includes(e.name)) continue;
          const p0 = add(e.p, e.n, ELECTRODE_H);
          const p1 = add(p0, e.n, 0.16);
          let pen = false;
          for (let i = 0; i <= 24; i++) {
            const u = i / 24;
            const v = 1 - u;
            const s = proj([0, 1, 2].map(
              (d) => v * v * v * p0[d] + 3 * v * v * u * p1[d] + 3 * v * u * u * p2[d] + u * u * u * end[d],
            ) as Vec3);
            if (!seen(s[0], s[1], s[2])) {
              pen = false;
              continue;
            }
            if (pen) cables.lineTo(s[0], s[1]);
            else cables.moveTo(s[0], s[1]);
            pen = true;
          }
        }
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = Math.max(0.9, 1.05 * k);
        ctx.stroke(cables);
        ctx.globalAlpha = 1;
        const s = proj(end);
        if (seen(s[0], s[1], s[2])) {
          const r = 4 * k;
          ctx.fillStyle = paper;
          ctx.strokeStyle = ink;
          ctx.lineWidth = Math.max(1, k);
          ctx.fillRect(s[0] - r, s[1] - r * 0.7, r * 2, r * 1.4);
          ctx.strokeRect(s[0] - r, s[1] - r * 0.7, r * 2, r * 1.4);
        }
      }

      // Electrodes, nearest last: small cylinders standing off the scalp.
      const shown = data.electrodes
        .map((e) => {
          const top = add(e.p, e.n, ELECTRODE_H);
          return { e, top, s: proj(top) };
        })
        .filter((x) => rot(x.e.n)[2] > -0.25 && seen(x.s[0], x.s[1], x.s[2]))
        .sort((a, b) => a.s[2] - b.s[2]);
      for (const { e, top } of shown) {
        const on = e.name === lit;
        const n = e.n;
        const u = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        const v = cross(n, u);
        const rim = (c: Vec3) =>
          Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const p = proj(add(add(c, u, Math.cos(a) * ELECTRODE_R), v, Math.sin(a) * ELECTRODE_R));
            return [p[0], p[1]] as [number, number];
          });
        const topRim = rim(top);
        const outline = hull([...rim(e.p), ...topRim]);
        ctx.beginPath();
        outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = paper;
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(0.8, 0.9 * k);
        ctx.stroke();
        ctx.beginPath();
        topRim.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = on ? accent : paper;
        ctx.fill();
        ctx.strokeStyle = on ? ink : accent;
        ctx.lineWidth = Math.max(0.9, 1.1 * k);
        ctx.stroke();
        if (on) {
          const c = proj(top);
          ctx.beginPath();
          ctx.arc(c[0], c[1], ELECTRODE_R * scale * (1.2 + 1.4 * pulse), 0, Math.PI * 2);
          ctx.globalAlpha = 1 - pulse;
          ctx.strokeStyle = accent;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (now - last >= 1000 / FPS - 2) {
        last = now;
        draw(now);
      }
      if (visible && !reduced) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      draw(performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    // Fetched a little before the figure scrolls into view...
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || data) return;
        near.disconnect();
        loadBaked().then((baked) => {
          if (!alive) return;
          data = baked;
          draw(performance.now());
        });
      },
      { rootMargin: '600px 0px' },
    );
    near.observe(canvas);
    // ...and animated only while it is on screen.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    return () => {
      alive = false;
      ro.disconnect();
      near.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={canvasRef} className={`head3d ${className}`} aria-hidden />;
};

export default EegHead;
