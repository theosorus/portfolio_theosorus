import { useEffect, useRef } from 'react';
import { inCap, loadHead, scatter, simplify, slice, type HeadModel, type Mesh, type Segment, type SurfacePoint, type Vec3 } from './model';

/**
 * Ways of drawing the head:
 * - points: a 3D scan, dots shaded by the light;
 * - contours: horizontal slices, like a topographic map;
 * - profiles: vertical slices from ear to ear, each one a profile of the face;
 * - wire: a faceted mesh with its hidden edges removed;
 * - sculpt: solid facets, lit from the top left, with a violet rim.
 */
export type HeadVariant = 'points' | 'contours' | 'profiles' | 'wire' | 'sculpt';

/** Electrodes lit in turn when no `active` one is given. */
const CYCLE = ['Fp1', 'F3', 'C3', 'P3', 'O1', 'Fp2', 'F4', 'C4', 'P4', 'O2', 'Fz', 'Cz'];
/** Turn speed, in radians per second, and the view when motion is reduced. */
const SPIN = 0.45;
const REST_YAW = 0.7;
const PITCH = 0.22;
/** Light direction, in view space (from the top left, in front). */
const LIGHT: Vec3 = (() => {
  const l: Vec3 = [-0.5, 0.55, 0.67];
  const n = Math.hypot(...l);
  return [l[0] / n, l[1] / n, l[2] / n];
})();

/** What each drawing needs, built once from the model. */
interface Prepared {
  model: HeadModel;
  points?: (SurfacePoint & { cap: boolean })[];
  segments?: (Segment & { cap: boolean })[];
  mesh?: Mesh & { cap: Uint8Array };
}

function prepare(model: HeadModel, variant: HeadVariant): Prepared {
  const steps = (from: number, to: number, step: number) =>
    Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
  const capOf = (a: Vec3, b: Vec3): boolean => inCap([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  switch (variant) {
    case 'points':
      return { model, points: scatter(model, 16000).map((s) => ({ ...s, cap: inCap(s.p) })) };
    case 'contours':
      return { model, segments: slice(model, 1, steps(-0.97, 0.99, 0.042)).map((s) => ({ ...s, cap: capOf(s.a, s.b) })) };
    case 'profiles':
      return { model, segments: slice(model, 0, steps(-0.63, 0.63, 0.07)).map((s) => ({ ...s, cap: capOf(s.a, s.b) })) };
    case 'wire':
    case 'sculpt': {
      const m = simplify(model, variant === 'wire' ? 0.075 : 0.042);
      const cap = new Uint8Array(m.tri.length / 3);
      for (let f = 0; f < cap.length; f++) {
        const c: Vec3 = [0, 0, 0];
        for (let j = 0; j < 3; j++) for (let d = 0; d < 3; d++) c[d] += m.pos[m.tri[f * 3 + j] * 3 + d] / 3;
        cap[f] = inCap(c) ? 1 : 0;
      }
      return { model, mesh: { ...m, cap } };
    }
  }
}

const hex = (h: string): Vec3 => {
  const v = h.replace('#', '');
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
};
const mix = (a: Vec3, b: Vec3, f: number): Vec3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const rgb = (c: Vec3) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

interface HeadCanvasProps {
  variant: HeadVariant;
  /** Electrode to light up; without it, they light up in turn. */
  active?: string | null;
  className?: string;
}

/** A head wearing an EEG cap, turning slowly, drawn on a canvas in the site's colours. */
const HeadCanvas = ({ variant, active, className = '' }: HeadCanvasProps) => {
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
    const INK = hex(ink.startsWith('#') ? ink : '#f1f3f8');
    const ACCENT = hex(accent.startsWith('#') ? accent : '#a78bfa');
    const DARK = hex('#082552');

    let W = 0;
    let H = 0;
    let raf = 0;
    let visible = false;
    let last = 0;
    let alive = true;
    let data: Prepared | null = null;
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

      const rot = (x: number, y: number, z: number): Vec3 => {
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
      };
      const toScreen = (p: Vec3): Vec3 => {
        const [x, y, z] = rot(p[0], p[1], p[2]);
        return [ox + x * scale, oy - y * scale, z];
      };
      const lambert = (n: Vec3) => {
        const r = rot(n[0], n[1], n[2]);
        return { facing: r[2], light: Math.max(0, r[0] * LIGHT[0] + r[1] * LIGHT[1] + r[2] * LIGHT[2]) };
      };

      const { model } = data;
      let overlay = true;

      if (data.points) {
        const paths = [0, 1].map(() => [0, 1, 2, 3].map(() => new Path2D()));
        const size = Math.max(0.9, 0.95 * k);
        for (const s of data.points) {
          const { facing, light } = lambert(s.n);
          if (facing <= 0) continue;
          const [x, y] = toScreen(s.p);
          const shade = Math.min(3, Math.floor((0.15 + 0.85 * light) * 4));
          paths[s.cap ? 1 : 0][shade].rect(x - size / 2, y - size / 2, size, size);
        }
        [ink, accent].forEach((c, i) =>
          paths[i].forEach((p, shade) => {
            ctx.globalAlpha = [0.14, 0.34, 0.66, 1][shade];
            ctx.fillStyle = c;
            ctx.fill(p);
          }),
        );
        ctx.globalAlpha = 1;
      }

      if (data.segments) {
        const paths = [0, 1].map(() => [0, 1, 2, 3].map(() => new Path2D()));
        // Profiles skip the skin seen edge-on, where their slices bunch up.
        const minFacing = variant === 'profiles' ? 0.14 : 0;
        for (const s of data.segments) {
          const { facing, light } = lambert(s.n);
          if (facing <= minFacing) continue;
          const a = toScreen(s.a);
          const b = toScreen(s.b);
          const shade = Math.min(3, Math.floor((0.2 + 0.8 * light) * 4));
          const p = paths[s.cap ? 1 : 0][shade];
          p.moveTo(a[0], a[1]);
          p.lineTo(b[0], b[1]);
        }
        ctx.lineWidth = Math.max(0.8, 0.9 * k);
        [ink, accent].forEach((c, i) =>
          paths[i].forEach((p, shade) => {
            ctx.globalAlpha = [0.25, 0.45, 0.7, 1][shade];
            ctx.strokeStyle = c;
            ctx.stroke(p);
          }),
        );
        ctx.globalAlpha = 1;
      }

      if (data.mesh) {
        const { pos, tri, cap } = data.mesh;
        const n = pos.length / 3;
        const sx = new Float32Array(n);
        const syy = new Float32Array(n);
        const sz = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const [x, y, z] = toScreen([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]);
          sx[i] = x;
          syy[i] = y;
          sz[i] = z;
        }
        const faces: { f: number; z: number; light: number; rim: number }[] = [];
        for (let f = 0; f < tri.length / 3; f++) {
          const a = tri[f * 3];
          const b = tri[f * 3 + 1];
          const c = tri[f * 3 + 2];
          // Screen-space winding: facing the viewer when counter-clockwise on screen (y down).
          const area = (sx[b] - sx[a]) * (syy[c] - syy[a]) - (syy[b] - syy[a]) * (sx[c] - sx[a]);
          if (area >= 0) continue;
          const e1: Vec3 = [pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]];
          const e2: Vec3 = [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]];
          const nn: Vec3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          const len = Math.hypot(...nn) || 1;
          const { facing, light } = lambert([nn[0] / len, nn[1] / len, nn[2] / len]);
          faces.push({ f, z: (sz[a] + sz[b] + sz[c]) / 3, light, rim: (1 - Math.max(0, facing)) ** 3 });
        }
        faces.sort((p, q) => p.z - q.z);
        ctx.lineJoin = 'round';
        for (const { f, light, rim } of faces) {
          const a = tri[f * 3];
          const b = tri[f * 3 + 1];
          const c = tri[f * 3 + 2];
          ctx.beginPath();
          ctx.moveTo(sx[a], syy[a]);
          ctx.lineTo(sx[b], syy[b]);
          ctx.lineTo(sx[c], syy[c]);
          ctx.closePath();
          if (variant === 'wire') {
            ctx.fillStyle = paper;
            ctx.fill();
            ctx.globalAlpha = cap[f] ? 0.85 : 0.2 + 0.5 * light;
            ctx.strokeStyle = cap[f] ? accent : ink;
            ctx.lineWidth = Math.max(0.6, 0.7 * k);
            ctx.stroke();
            ctx.globalAlpha = 1;
          } else {
            let col = mix(DARK, INK, 0.08 + 0.8 * light ** 1.2);
            if (cap[f]) col = mix(col, ACCENT, 0.45);
            col = mix(col, ACCENT, Math.min(1, rim * 0.9));
            ctx.fillStyle = rgb(col);
            ctx.strokeStyle = rgb(col);
            ctx.lineWidth = 0.6;
            ctx.fill();
            ctx.stroke();
          }
        }
        overlay = variant === 'sculpt';
      }

      // The cap: its lines over the scalp, front side only.
      if (overlay) {
        ctx.beginPath();
        for (const line of model.capLines) {
          let pen = false;
          for (const s of line) {
            if (lambert(s.n).facing <= 0.02) {
              pen = false;
              continue;
            }
            const [x, y] = toScreen(s.p);
            if (pen) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            pen = true;
          }
        }
        ctx.strokeStyle = variant === 'sculpt' ? ink : accent;
        ctx.globalAlpha = variant === 'sculpt' ? 0.55 : 0.9;
        ctx.lineWidth = Math.max(0.8, 0.9 * k);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Electrodes, nearest last; the active one in violet with a ring.
      const lit = activeRef.current ?? CYCLE[Math.floor(t / 1.4) % CYCLE.length];
      const pulse = reduced ? 0.5 : (t % 1.4) / 1.4;
      const shown = model.electrodes
        .map((e) => ({ e, s: toScreen(e.p), facing: lambert(e.n).facing }))
        .filter((x) => x.facing > -0.02)
        .sort((a, b) => a.s[2] - b.s[2]);
      for (const { e, s, facing } of shown) {
        const on = e.name === lit;
        const r = (on ? 3.4 : 2.7) * k * (0.55 + 0.45 * Math.max(0, facing));
        ctx.beginPath();
        ctx.ellipse(s[0], s[1], r, r * (0.45 + 0.55 * Math.max(0, facing)), 0, 0, Math.PI * 2);
        ctx.fillStyle = on ? accent : paper;
        ctx.fill();
        ctx.lineWidth = Math.max(1, 1.1 * k);
        ctx.strokeStyle = on ? ink : accent;
        ctx.stroke();
        if (on) {
          ctx.beginPath();
          ctx.arc(s[0], s[1], r * (1.3 + 1.6 * pulse), 0, Math.PI * 2);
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
      // The model is only fetched once the figure comes into view.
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

export default HeadCanvas;
