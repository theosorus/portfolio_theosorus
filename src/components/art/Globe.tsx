// From portfolio_v2 (src/components/art/Globe.tsx), with its single dark theme.
import { useEffect, useRef } from 'react';
import { LAND_MASK, LAND_POINTS } from './land';

export interface Place {
  lat: number;
  lon: number;
}

interface GlobeProps {
  places: readonly Place[];
  /** Where the trips start from; the active place gets an arc from here. */
  home: Place;
  /** Index of the highlighted place, or null. */
  active: number | null;
  /** Called with the place under the pointer, or null when there is none. */
  onPoint: (index: number | null) => void;
}

const DEG = Math.PI / 180;
/** Idle rotation, in degrees per second. */
const SPIN = 7;
/** View latitude while idle, and the limits of tilting, in degrees. */
const REST_LAT = 28;
const MIN_LAT = -25;
const MAX_LAT = 55;
/** Arc drawing time, in ms. */
const ARC_MS = 700;
/** Pointer distance, in px, under which a marker counts as hovered. */
const HIT = 12;
/** Closest zoom, for trips near home. */
const MAX_ZOOM = 2.2;

/** Unit vector of a latitude / longitude: y up, z towards the viewer at 0, 0. */
const toVec = (lat: number, lon: number): [number, number, number] => [
  Math.cos(lat * DEG) * Math.sin(lon * DEG),
  Math.sin(lat * DEG),
  Math.cos(lat * DEG) * Math.cos(lon * DEG),
];

/** Land points: the Fibonacci lattice of `scripts/globe-land.mjs`, filtered by the mask. */
const LAND = (() => {
  const bits = Uint8Array.from(atob(LAND_MASK), (c) => c.charCodeAt(0));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (let i = 0; i < LAND_POINTS; i++) {
    if (!(bits[i >> 3]! & (1 << (i & 7)))) continue;
    const y = 1 - (2 * i + 1) / LAND_POINTS;
    const r = Math.sqrt(1 - y * y);
    xs.push(Math.cos(golden * i) * r);
    ys.push(y);
    zs.push(Math.sin(golden * i) * r);
  }
  return { x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs) };
})();

/** Distance between neighbouring land points, in radians. */
const SPACING = Math.sqrt((4 * Math.PI) / LAND_POINTS);

/** Shortest signed difference between two angles, in degrees. */
const angleDiff = (to: number, from: number) => ((((to - from) % 360) + 540) % 360) - 180;

/** Angle between two places seen from the centre of the Earth, in radians. */
function separation(a: Place, b: Place) {
  const [ax, ay, az] = toVec(a.lat, a.lon);
  const [bx, by, bz] = toVec(b.lat, b.lon);
  return Math.acos(Math.min(1, ax * bx + ay * by + az * bz));
}

/** Point halfway along the great circle between two places. */
function midpoint(a: Place, b: Place): Place {
  const [ax, ay, az] = toVec(a.lat, a.lon);
  const [bx, by, bz] = toVec(b.lat, b.lon);
  const x = ax + bx;
  const y = ay + by;
  const z = az + bz;
  const n = Math.hypot(x, y, z) || 1;
  return { lat: Math.asin(y / n) / DEG, lon: Math.atan2(x, z) / DEG };
}

/**
 * Dotted globe on a canvas, drawn with the theme's colours. It turns slowly
 * while idle, turns to face the active place (and the way there from home),
 * and can be dragged.
 */
const Globe = ({ places, home, active, onPoint }: GlobeProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Read by the drawing loop, which lives for the whole life of the component.
  const activeRef = useRef(active);
  const onPointRef = useRef(onPoint);
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    onPointRef.current = onPoint;
  }, [onPoint]);

  useEffect(() => {
    activeRef.current = active;
    wakeRef.current();
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cs = getComputedStyle(canvas);
    const color = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    const ink = color('--art-stroke', '#1e1e1e');
    const paper = color('--art-bg', '#efefef');
    const mark = color('--globe-mark', '#7c3aed');

    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let visible = false;
    let last = 0;
    // View centre, in degrees.
    let lon = 10;
    let lat = REST_LAT;
    let zoom = 1;
    let drag: { x: number; y: number; lon: number; lat: number; id: number } | null = null;
    let shown: number | null = null;
    let arc = 0;
    let arcStart = 0;

    // Rotation of the current view, refreshed once per frame.
    let sl = 0;
    let cl = 1;
    let sp = 0;
    let cp = 1;
    const setView = () => {
      sl = Math.sin(lon * DEG);
      cl = Math.cos(lon * DEG);
      sp = Math.sin(lat * DEG);
      cp = Math.cos(lat * DEG);
    };
    /** Rotates a unit vector into view space: x right, y up, z towards the viewer. */
    const view = (x: number, y: number, z: number): [number, number, number] => {
      const x1 = x * cl - z * sl;
      const z1 = x * sl + z * cl;
      return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
    };

    const geometry = () => {
      const R = Math.min(W, H) * 0.45 * zoom;
      return { R, cx: W / 2, cy: H / 2 };
    };

    /** View that shows home and the active place together, zoomed in when they are close. */
    const target = () => {
      const i = activeRef.current;
      if (i === null) return null;
      const p = midpoint(home, places[i]!);
      // Keep both ends within about 70% of the half-frame.
      const half = Math.sin(separation(home, places[i]!) / 2);
      return {
        lon: p.lon,
        lat: Math.min(MAX_LAT, Math.max(MIN_LAT, p.lat)),
        zoom: Math.min(MAX_ZOOM, Math.max(1, 0.78 / Math.max(half, 1e-3))),
      };
    };

    const draw = () => {
      const { R, cx, cy } = geometry();
      setView();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Disc, so the frame's dot grid does not show through the sea.
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = paper;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink;
      ctx.stroke();

      // Land, in four shades: dots fade towards the rim.
      // Dots cover about half the gap to their neighbours, whatever the zoom.
      const size = Math.max(0.9, R * SPACING * 0.55);
      const half = size / 2;
      const shades = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < LAND.x.length; i++) {
        const [x, y, z] = view(LAND.x[i]!, LAND.y[i]!, LAND.z[i]!);
        if (z <= 0) continue;
        const px = cx + x * R;
        const py = cy - y * R;
        if (px < -size || py < -size || px > W + size || py > H + size) continue;
        shades[Math.min(3, Math.floor(z * 4))]!.rect(px - half, py - half, size, size);
      }
      ctx.fillStyle = ink;
      shades.forEach((p, k) => {
        ctx.globalAlpha = 0.22 + k * 0.22;
        ctx.fill(p);
      });
      ctx.globalAlpha = 1;

      // Home: a small cross.
      const [hx, hy, hz] = view(...toVec(home.lat, home.lon));
      if (hz > 0) {
        const x = cx + hx * R;
        const y = cy - hy * R;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x, y + 4);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }

      // Way from home to the active place, lifted off the surface.
      if (shown !== null && arc > 0) {
        const a = toVec(home.lat, home.lon);
        const b = toVec(places[shown]!.lat, places[shown]!.lon);
        const omega = separation(home, places[shown]!);
        const lift = 0.06 + 0.22 * (omega / Math.PI);
        const steps = 48;
        ctx.beginPath();
        let pen = false;
        for (let k = 0; k <= steps * arc; k++) {
          const t = k / steps;
          const s = Math.sin(omega) || 1;
          const wa = Math.sin((1 - t) * omega) / s;
          const wb = Math.sin(t * omega) / s;
          const h = 1 + lift * Math.sin(Math.PI * t);
          const [x, y, z] = view(
            (wa * a[0] + wb * b[0]) * h,
            (wa * a[1] + wb * b[1]) * h,
            (wa * a[2] + wb * b[2]) * h,
          );
          // Hidden only when behind the globe and inside its outline.
          const seen = z > 0 || x * x + y * y > 1;
          if (seen) {
            if (pen) ctx.lineTo(cx + x * R, cy - y * R);
            else ctx.moveTo(cx + x * R, cy - y * R);
          }
          pen = seen;
        }
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = mark;
        ctx.stroke();
      }

      // Places: squares, the active one larger and ringed.
      places.forEach((p, i) => {
        const [x, y, z] = view(...toVec(p.lat, p.lon));
        if (z <= 0) return;
        const px = cx + x * R;
        const py = cy - y * R;
        const on = i === shown;
        const s = on ? 7 : 5;
        ctx.fillStyle = mark;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1;
        ctx.fillRect(px - s / 2, py - s / 2, s, s);
        ctx.strokeRect(px - s / 2, py - s / 2, s, s);
        if (on) {
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, Math.PI * 2);
          ctx.strokeStyle = mark;
          ctx.stroke();
        }
      });
    };

    /** Advances the view; returns true while something still moves. */
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const goal = target();
      const current = activeRef.current;
      if (current !== shown) {
        shown = current;
        arc = 0;
        arcStart = now;
      }
      let moving = false;
      if (drag) {
        moving = false;
      } else if (goal) {
        const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
        const dLon = angleDiff(goal.lon, lon);
        const dLat = goal.lat - lat;
        const dZoom = goal.zoom - zoom;
        lon += dLon * k;
        lat += dLat * k;
        zoom += dZoom * k;
        moving = Math.abs(dLon) > 0.05 || Math.abs(dLat) > 0.05 || Math.abs(dZoom) > 0.002;
      } else {
        const k = reduced ? 1 : 1 - Math.exp(-dt * 4);
        zoom += (1 - zoom) * k;
        if (!reduced) {
          lon -= SPIN * dt;
          lat += (REST_LAT - lat) * (1 - Math.exp(-dt * 2));
          moving = true;
        }
      }
      if (shown !== null) {
        arc = reduced ? 1 : Math.min(1, (now - arcStart) / ARC_MS);
        if (arc < 1) moving = true;
      }
      return moving;
    };

    const frame = (now: number) => {
      raf = 0;
      const moving = step(now);
      draw();
      if (moving && visible) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf && visible && W) raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      draw();
      wake();
    };

    /** Index of the visible place nearest to a point of the canvas, if close enough. */
    const hit = (mx: number, my: number) => {
      const { R, cx, cy } = geometry();
      setView();
      let best: number | null = null;
      let bestD = HIT;
      places.forEach((p, i) => {
        const [x, y, z] = view(...toVec(p.lat, p.lon));
        if (z <= 0) return;
        const d = Math.hypot(cx + x * R - mx, cy - y * R - my);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      return best;
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, lon, lat, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('globe--drag');
    };
    const onMove = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) {
        const { R } = geometry();
        lon = drag.lon - ((e.clientX - drag.x) / R) / DEG;
        lat = Math.min(MAX_LAT + 20, Math.max(MIN_LAT - 20, drag.lat + ((e.clientY - drag.y) / R) / DEG));
        draw();
        return;
      }
      // The globe turns once a place is picked, so the pick stays until the
      // pointer reaches another marker or leaves the globe.
      if (e.pointerType !== 'mouse') return;
      const i = hit(...local(e));
      if (i !== null) onPointRef.current(i);
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4;
      drag = null;
      canvas.classList.remove('globe--drag');
      // A tap on a marker selects it.
      if (!moved) onPointRef.current(hit(...local(e)));
      wake();
    };
    const onLeave = (e: PointerEvent) => {
      if (!drag && e.pointerType === 'mouse') onPointRef.current(null);
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    });
    io.observe(canvas);

    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      wakeRef.current = () => {};
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [places, home]);

  return <canvas ref={canvasRef} className="globe" aria-hidden />;
};

export default Globe;
