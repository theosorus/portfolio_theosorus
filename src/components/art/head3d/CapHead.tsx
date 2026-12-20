import { useEffect, useRef } from 'react';
import { adaptiveMesh, capNet, capShell, loadHead, nape, slice, type HeadModel, type Mesh, type Segment, type SurfacePoint, type Vec3 } from './model';

/**
 * The head drawn as vertical lines from ear to ear, with what is behind it
 * hidden (a depth buffer is rebuilt every frame), wearing a cap that stands
 * off the scalp:
 * - net: straps between the electrodes, electrodes as small cylinders;
 * - cables: the same, with a cable from each recorded electrode to the nape;
 * - shell: a fabric cap over the skull, ribbed, the electrodes through it;
 * - engraved: thicker lines where the light falls, a fine net and flat electrodes;
 * - mesh: the head as a faceted wireframe (hidden edges removed) wearing the net,
 *   with its cables to the nape.
 */
export type CapVariant = 'net' | 'cables' | 'shell' | 'engraved' | 'mesh';


const CYCLE = ['Fp1', 'F3', 'C3', 'P3', 'O1', 'Fp2', 'F4', 'C4', 'P4', 'O2', 'Fz', 'Cz'];
const SPIN = 0.45;
const REST_YAW = 0.7;
const PITCH = 0.22;
/** How far behind the visible surface a point may be and still be drawn, in model units. */
const EPS = 0.018;
/** Cap pieces: how far above the scalp, and their sizes, in model units. */
const STRAP_LIFT = 0.022;
const STRAP_HALF = 0.016;
const SHELL_LIFT = 0.035;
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

interface Prepared {
  model: HeadModel;
  lines: Segment[];
  /** The faceted head of the 'mesh' drawing. */
  wire: Mesh | null;
  net: SurfacePoint[][];
  shell: (Mesh & { hem: SurfacePoint[] }) | null;
  ribs: Segment[];
  nape: SurfacePoint | null;
}

function prepare(model: HeadModel, variant: CapVariant): Prepared {
  const step = variant === 'engraved' ? 0.04 : 0.05;
  const levels = Array.from({ length: Math.floor(1.3 / step) + 1 }, (_, i) => -0.65 + i * step);
  const shell = variant === 'shell' ? capShell(model, SHELL_LIFT) : null;
  const ribLevels = Array.from({ length: 30 }, (_, i) => 0.2 + i * 0.03);
  const wire = variant === 'mesh' ? adaptiveMesh(model) : null;
  return {
    model,
    lines: wire ? [] : slice(model, 0, levels),
    wire,
    net: variant === 'shell' ? [] : capNet(model),
    shell,
    ribs: shell ? slice(shell, 1, ribLevels) : [],
    nape: variant === 'cables' || variant === 'mesh' ? nape(model) : null,
  };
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

interface CapHeadProps {
  variant: CapVariant;
  /** Electrode to light up; without it, they light up in turn. */
  active?: string | null;
  className?: string;
}

const CapHead = ({ variant, active, className = '' }: CapHeadProps) => {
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
    let data: Prepared | null = null;
    let depth = new Float32Array(0);
    const start = performance.now();

    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (!data || !W) return;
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
      const facingOf = (n: Vec3) => rot(n)[2];
      const lightOf = (n: Vec3) => {
        const r = rot(n);
        return Math.max(0, r[0] * LIGHT[0] + r[1] * LIGHT[1] + r[2] * LIGHT[2]);
      };

      // Depth buffer, one cell per CSS pixel: the nearest surface at each pixel.
      const dw = Math.ceil(W);
      const dh = Math.ceil(H);
      if (depth.length !== dw * dh) depth = new Float32Array(dw * dh);
      depth.fill(-Infinity);
      const rasterize = (mesh: Mesh) => {
        const { pos, tri } = mesh;
        const n = pos.length / 3;
        const X = new Float32Array(n);
        const Y = new Float32Array(n);
        const Z = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const [x, y, z] = proj([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]);
          X[i] = x;
          Y[i] = y;
          Z[i] = z;
        }
        for (let f = 0; f < tri.length; f += 3) {
          const a = tri[f];
          const b = tri[f + 1];
          const c = tri[f + 2];
          const area = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
          if (area >= 0) continue; // seen from behind
          const minX = Math.max(0, Math.floor(Math.min(X[a], X[b], X[c])));
          const maxX = Math.min(dw - 1, Math.ceil(Math.max(X[a], X[b], X[c])));
          const minY = Math.max(0, Math.floor(Math.min(Y[a], Y[b], Y[c])));
          const maxY = Math.min(dh - 1, Math.ceil(Math.max(Y[a], Y[b], Y[c])));
          // Faces smaller than a pixel still mark the pixel they fall in.
          const cx = Math.min(dw - 1, Math.max(0, ((X[a] + X[b] + X[c]) / 3) | 0));
          const cyy = Math.min(dh - 1, Math.max(0, ((Y[a] + Y[b] + Y[c]) / 3) | 0));
          const zc = (Z[a] + Z[b] + Z[c]) / 3;
          if (zc > depth[cyy * dw + cx]) depth[cyy * dw + cx] = zc;
          for (let py = minY; py <= maxY; py++) {
            for (let px = minX; px <= maxX; px++) {
              const qx = px + 0.5;
              const qy = py + 0.5;
              const w0 = (X[c] - X[b]) * (qy - Y[b]) - (Y[c] - Y[b]) * (qx - X[b]);
              const w1 = (X[a] - X[c]) * (qy - Y[c]) - (Y[a] - Y[c]) * (qx - X[c]);
              const w2 = (X[b] - X[a]) * (qy - Y[a]) - (Y[b] - Y[a]) * (qx - X[a]);
              if (w0 > 0 || w1 > 0 || w2 > 0) continue;
              const z = (w0 * Z[a] + w1 * Z[b] + w2 * Z[c]) / area;
              const i = py * dw + px;
              if (z > depth[i]) depth[i] = z;
            }
          }
        }
        return { X, Y, Z };
      };

      if (data.wire) {
        // Faceted head: the depth buffer comes from the facets themselves, and they
        // are painted far to near, each filled so it hides the edges behind it.
        const { pos, tri } = data.wire;
        const { X, Y, Z } = rasterize(data.wire);
        const faces: { f: number; z: number; light: number }[] = [];
        for (let f = 0; f < tri.length; f += 3) {
          const a = tri[f];
          const b = tri[f + 1];
          const c = tri[f + 2];
          if ((X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]) >= 0) continue;
          const e1: Vec3 = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]];
          const e2: Vec3 = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]];
          faces.push({ f, z: (Z[a] + Z[b] + Z[c]) / 3, light: lightOf(unit(cross(e1, e2))) });
        }
        faces.sort((p, q) => p.z - q.z);
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(0.6, 0.75 * k);
        for (const { f, light } of faces) {
          const a = tri[f];
          const b = tri[f + 1];
          const c = tri[f + 2];
          ctx.beginPath();
          ctx.moveTo(X[a], Y[a]);
          ctx.lineTo(X[b], Y[b]);
          ctx.lineTo(X[c], Y[c]);
          ctx.closePath();
          ctx.fillStyle = paper;
          ctx.fill();
          ctx.globalAlpha = 0.25 + 0.6 * light;
          ctx.strokeStyle = ink;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      } else {
        rasterize(data.model);
        if (data.shell) rasterize(data.shell);
      }

      /** True when a projected point is not behind the head. */
      const seen = (s: Vec3) => {
        const x = s[0] | 0;
        const y = s[1] | 0;
        if (x < 0 || y < 0 || x >= dw || y >= dh) return true;
        return s[2] >= depth[y * dw + x] - EPS;
      };

      // Head: vertical lines, only where nothing hides them.
      const engraved = variant === 'engraved';
      const buckets = [0, 1, 2, 3].map(() => new Path2D());
      for (const s of data.lines) {
        if (facingOf(s.n) <= 0) continue;
        const a = proj(s.a);
        const b = proj(s.b);
        if (!seen([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2])) continue;
        const bucket = Math.min(3, Math.floor((0.2 + 0.8 * lightOf(s.n)) * 4));
        buckets[bucket].moveTo(a[0], a[1]);
        buckets[bucket].lineTo(b[0], b[1]);
      }
      ctx.lineCap = 'round';
      buckets.forEach((p, i) => {
        ctx.strokeStyle = ink;
        if (engraved) {
          ctx.globalAlpha = 0.9;
          ctx.lineWidth = [0.45, 0.8, 1.25, 1.75][i] * k;
        } else {
          ctx.globalAlpha = [0.3, 0.5, 0.75, 1][i];
          ctx.lineWidth = Math.max(0.8, 0.95 * k);
        }
        ctx.stroke(p);
      });
      ctx.globalAlpha = 1;

      /** A strap along `line`, `lift` above it and `half` wide on each side; filled so it covers what is under it. */
      const ribbon = (line: SurfacePoint[], lift: number, half: number, closed = false) => {
        const pts = line.map((s, i) => {
          const next = line[closed ? (i + 1) % line.length : Math.min(line.length - 1, i + 1)];
          const prev = line[closed ? (i - 1 + line.length) % line.length : Math.max(0, i - 1)];
          const side = unit(cross(sub(next.p, prev.p), s.n));
          const c = add(s.p, s.n, lift);
          return { c: proj(c), l: proj(add(c, side, half)), r: proj(add(c, side, -half)) };
        });
        let run: typeof pts = [];
        const flush = () => {
          if (run.length >= 2) {
            if (engraved) {
              ctx.beginPath();
              run.forEach((q, i) => (i ? ctx.lineTo(q.c[0], q.c[1]) : ctx.moveTo(q.c[0], q.c[1])));
              ctx.strokeStyle = accent;
              ctx.lineWidth = Math.max(0.9, 1.1 * k);
              ctx.stroke();
            } else {
              ctx.beginPath();
              run.forEach((q, i) => (i ? ctx.lineTo(q.l[0], q.l[1]) : ctx.moveTo(q.l[0], q.l[1])));
              for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i].r[0], run[i].r[1]);
              ctx.closePath();
              ctx.fillStyle = paper;
              ctx.fill();
              ctx.strokeStyle = accent;
              ctx.lineWidth = Math.max(0.8, 0.9 * k);
              ctx.stroke();
            }
          }
          run = [];
        };
        for (const q of pts) {
          if (seen(q.c)) run.push(q);
          else flush();
        }
        flush();
      };

      // Shell: ribs across the fabric, and a hem along its edge.
      if (data.shell) {
        const ribs = new Path2D();
        for (const s of data.ribs) {
          if (facingOf(s.n) <= 0) continue;
          const a = proj(s.a);
          const b = proj(s.b);
          if (!seen([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2])) continue;
          ribs.moveTo(a[0], a[1]);
          ribs.lineTo(b[0], b[1]);
        }
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = Math.max(0.8, 0.95 * k);
        ctx.stroke(ribs);
        ctx.globalAlpha = 1;
        // The hem: a band along the edge of the cap, over the ragged end of the fabric.
        ribbon(data.shell.hem, 0.004, 0.032, true);
      }

      // Net: straps standing off the scalp.
      for (const strap of data.net) ribbon(strap, STRAP_LIFT, STRAP_HALF);

      const lit = activeRef.current ?? CYCLE[Math.floor(t / 1.4) % CYCLE.length];
      const pulse = reduced ? 0.5 : (t % 1.4) / 1.4;
      const electrodes = data.model.electrodes;

      // Cables: from each recorded electrode, over the back of the head, to the nape.
      if (data.nape) {
        const end = add(data.nape.p, data.nape.n, 0.05);
        const cables = new Path2D();
        for (const e of electrodes) {
          if (!CYCLE.includes(e.name)) continue;
          const p0 = add(e.p, e.n, ELECTRODE_H);
          // Out from the electrode, then down the back of the head.
          const p1 = add(p0, e.n, 0.16);
          const p2 = add(end, add(data.nape.n, [0, 0.9, 0], 1), 0.32);
          let pen = false;
          for (let i = 0; i <= 28; i++) {
            const u = i / 28;
            const v = 1 - u;
            const p: Vec3 = [0, 1, 2].map(
              (d) => v * v * v * p0[d] + 3 * v * v * u * p1[d] + 3 * v * u * u * p2[d] + u * u * u * end[d],
            ) as Vec3;
            const s = proj(p);
            if (!seen(s)) {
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
        if (seen(s)) {
          const r = 4 * k;
          ctx.fillStyle = paper;
          ctx.strokeStyle = ink;
          ctx.lineWidth = Math.max(1, k);
          ctx.fillRect(s[0] - r, s[1] - r * 0.7, r * 2, r * 1.4);
          ctx.strokeRect(s[0] - r, s[1] - r * 0.7, r * 2, r * 1.4);
        }
      }

      // Electrodes, nearest last: cylinders standing off the cap, or flat discs.
      const lift = data.shell ? SHELL_LIFT : 0;
      const shown = electrodes
        .map((e) => {
          const base = add(e.p, e.n, lift);
          const top = add(base, e.n, ELECTRODE_H);
          return { e, base, top, s: proj(top) };
        })
        .filter((x) => facingOf(x.e.n) > -0.25 && seen(x.s))
        .sort((a, b) => a.s[2] - b.s[2]);
      for (const { e, base, top } of shown) {
        const on = e.name === lit;
        const n = e.n;
        const u = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        const v = cross(n, u);
        const rim = (c: Vec3, r: number) =>
          Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const p = proj(add(add(c, u, Math.cos(a) * r), v, Math.sin(a) * r));
            return [p[0], p[1]] as [number, number];
          });
        const r = engraved ? ELECTRODE_R * 0.8 : ELECTRODE_R;
        const topRim = rim(engraved ? base : top, r);
        if (!engraved) {
          const outline = hull([...rim(base, r), ...topRim]);
          ctx.beginPath();
          outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.fillStyle = paper;
          ctx.fill();
          ctx.strokeStyle = ink;
          ctx.lineWidth = Math.max(0.8, 0.9 * k);
          ctx.stroke();
        }
        ctx.beginPath();
        topRim.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = on ? accent : paper;
        ctx.fill();
        ctx.strokeStyle = on ? ink : accent;
        ctx.lineWidth = Math.max(0.9, 1.1 * k);
        ctx.stroke();
        if (on) {
          const c = proj(engraved ? base : top);
          ctx.beginPath();
          ctx.arc(c[0], c[1], r * scale * (1.2 + 1.4 * pulse), 0, Math.PI * 2);
          ctx.globalAlpha = 1 - pulse;
          ctx.strokeStyle = accent;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (now - last >= 33) {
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
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !data) {
        loadHead().then((model) => {
          if (!alive) return;
          data = prepare(model, variant);
          draw(performance.now());
        });
      }
      if (visible && !raf && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    return () => {
      alive = false;
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [variant]);

  return <canvas ref={canvasRef} className={`head3d ${className}`} aria-hidden />;
};

export default CapHead;
