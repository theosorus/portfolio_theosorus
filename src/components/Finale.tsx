// From portfolio_v2 (closing animation under the footer).
import { useEffect, useRef, type RefObject } from 'react';
import { bloop, boing } from '../lib/sound';
import { mulberry32, newSeed } from '../lib/random';

const WORD = 'tcastillo';
// Inter Tight rather than the Domine of the titles: a serif gets muddy once
// extruded.
const FAMILY = "'Inter Tight Variable', 'Helvetica Neue', Arial, sans-serif";
const WEIGHT = 500;
/** Tracking, in em. */
const TRACKING = -0.035;

/** Copies of the word that make up one stroke. */
const STAMPS = 90;
// Scroll distance needed to paint a stroke, in window heights. This is the
// speed of the animation: larger is slower.
const FIRST_SCROLL = 0.9;
const LOOP_SCROLL = 1.8;
/** Most copies painted in one frame. */
const PER_FRAME = 3;
/** After a resize, how many recent copies are painted back. */
const REPLAY = STAMPS * 5;
/** Tallest the capitals of the full-size word may be, as a share of the canvas height. */
const MAX_CAP = 0.6;
/** Shortest gap between two bloops, in ms, so a fast scroll stays a ripple. */
const BLOOP_GAP = 85;

// A stroke drags the word from one place to another and leaves every copy on
// the canvas. Sizes are relative to the full-width word, `top` is the top of
// the capitals as a share of the window height, `bend` is how far the path bows
// sideways and `shift` where it ends left or right of centre, both as a share
// of the window width.
interface Stroke {
  from: { size: number; top: number };
  to: { size: number; top: number };
  bend: number;
  shift?: number;
}

const FIRST: Stroke = { from: { size: 1.25, top: 1.02 }, to: { size: 0.96, top: 0.12 }, bend: 0.05 };

// Played in a loop after the first stroke, for as long as the reader scrolls.
const LOOP: Stroke[] = [
  { from: { size: 1.35, top: 1.04 }, to: { size: 0.8, top: 0.56 }, bend: -0.12 },
  { from: { size: 1.1, top: 1.06 }, to: { size: 0.34, top: 0.7 }, bend: 0.17 },
  { from: { size: 0.7, top: 1.02 }, to: { size: 0.24, top: 0.4 }, bend: -0.2 },
  { from: { size: 1.5, top: 1.08 }, to: { size: 0.94, top: 0.74 }, bend: 0.09 },
  { from: { size: 0.3, top: 1.03 }, to: { size: 0.62, top: 0.34 }, bend: 0.18 },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Order in which round `round` of a drawing plays the loop strokes. */
function shuffled(seed: number, round: number) {
  const r = mulberry32(seed ^ Math.imul(round + 1, 0x9e3779b1));
  const order = LOOP.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/**
 * Stroke `n` of the drawing for `seed`: the designed strokes, played in a
 * shuffled order and each nudged (sizes, heights, side), so no two visits
 * paint the same picture. Depends only on its arguments, so copies can be
 * painted again after a resize.
 */
function strokeFor(seed: number, n: number): Stroke {
  const r = mulberry32(seed + Math.imul(n, 7919));
  const nudge = (v: number, amount: number) => v * (1 + (r() * 2 - 1) * amount);
  const side = () => (r() < 0.5 ? -1 : 1);
  if (n === 0) {
    return {
      from: { size: nudge(FIRST.from.size, 0.08), top: FIRST.from.top },
      to: { size: nudge(FIRST.to.size, 0.04), top: FIRST.to.top + (r() - 0.5) * 0.1 },
      bend: side() * (0.02 + r() * 0.08),
    };
  }
  const round = Math.floor((n - 1) / LOOP.length);
  const base = LOOP[shuffled(seed, round)[(n - 1) % LOOP.length]!]!;
  const to = { size: nudge(base.to.size, 0.15), top: clamp(base.to.top + (r() - 0.5) * 0.12, 0.3, 0.78) };
  return {
    from: { size: nudge(base.from.size, 0.15), top: base.from.top },
    to,
    bend: side() * Math.abs(base.bend) * (0.7 + r() * 0.6),
    // Only small words wander off centre, so none is cut by the window edge.
    shift: side() * r() * Math.max(0, 0.6 - to.size) * 0.4,
  };
}
// Position and size ease at different rates: that mismatch is what curves the
// sides of the extrusion. Both slow down on arrival.
const easeTop = (t: number) => Math.sin((t * Math.PI) / 2);
const easeSize = (t: number) => 1 - Math.pow(1 - t, 3.2);

interface FinaleProps {
  footerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLElement | null>;
}

/**
 * Closing word painted on a fixed canvas that is never cleared while the footer
 * is on screen: scrolling adds extruded copies on top of the previous ones.
 * Once the page has reached its end, further wheel, touch and key input keeps
 * adding more, without limit.
 */
const Finale = ({ footerRef, contentRef }: FinaleProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = footerRef.current;
    const content = contentRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !footer || !content || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cs = getComputedStyle(document.documentElement);
    const fill = cs.getPropertyValue('--extrude-fill').trim() || '#ececec';
    const stroke = cs.getPropertyValue('--art-stroke').trim() || '#1e1e1e';

    let W = 0;
    let H = 0;
    let dpr = 1;
    let size = 0;
    let cap = 0;
    let raf = 0;
    let alive = true;
    let visible = false;
    /** Scroll distance fed to the drawing since the footer appeared, in px. */
    let travel = 0;
    /** How far the end of the page was uncovered on the previous frame. */
    let shown = 0;
    /** Number of copies already on the canvas. */
    let drawn = 0;
    let touchY = 0;
    let lastBloop = 0;
    // A new picture on every visit to the footer.
    let seed = newSeed();
    let strokes: Stroke[] = [];
    const strokeOf = (n: number) => (strokes[n] ??= strokeFor(seed, n));

    /** Sound for the copies just painted, from `from` (included) to `to`. */
    const sing = (from: number, to: number) => {
      // Each stroke sets off with a spring; the copies that follow bubble,
      // higher as the word gets smaller.
      if (Math.ceil(from / STAMPS) * STAMPS < to) {
        boing();
        lastBloop = performance.now() + 250;
        return;
      }
      const now = performance.now();
      if (now - lastBloop < BLOOP_GAP) return;
      lastBloop = now;
      bloop((1.5 - scaleOf(to - 1)) / 1.3);
    };

    const setFont = () => {
      const font = (px: number) => {
        ctx.font = `${WEIGHT} ${px}px ${FAMILY}`;
        // Canvas letterSpacing is recent; without it the word is just looser.
        if ('letterSpacing' in ctx) {
          (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(TRACKING * px).toFixed(2)}px`;
        }
      };
      font(100);
      // Full width, unless that makes the capitals taller than MAX_CAP of the
      // (half-height) canvas.
      size = (100 * W * 0.98) / ctx.measureText(WORD).width;
      font(100);
      const capAt100 = ctx.measureText(WORD).actualBoundingBoxAscent || 72;
      size = Math.min(size, (100 * H * MAX_CAP) / capAt100);
      font(size);
      cap = ctx.measureText(WORD).actualBoundingBoxAscent || size * 0.72;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round';
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
    };

    /** Scale of copy number `i`, relative to the full-width word. */
    const scaleOf = (i: number) => {
      const { from, to } = strokeOf(Math.floor(i / STAMPS));
      return lerp(from.size, to.size, easeSize((i % STAMPS) / (STAMPS - 1)));
    };

    /** Paints copy number `i`. Depends only on `i` and the seed, so it can be replayed. */
    const stamp = (i: number) => {
      const { from, to, bend, shift = 0 } = strokeOf(Math.floor(i / STAMPS));
      const t = (i % STAMPS) / (STAMPS - 1);
      const s = scaleOf(i);
      const top = lerp(from.top, to.top, easeTop(t)) * H;
      // Starts centred, bows out on the way, ends `shift` off centre.
      const x = W * (0.5 + bend * Math.sin(Math.PI * t) + shift * easeTop(t));
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * top);
      ctx.lineWidth = 1 / s;
      ctx.fillText(WORD, 0, cap);
      ctx.strokeText(WORD, 0, cap);
    };

    /** Number of copies earned by the distance scrolled. */
    const target = () => {
      if (reduced) return STAMPS;
      const first = H * FIRST_SCROLL;
      const strokes = travel < first ? travel / first : 1 + (travel - first) / (H * LOOP_SCROLL);
      return Math.floor(strokes * STAMPS);
    };
    /** Inverse of `target`: the distance that earns `count` copies. */
    const distanceFor = (count: number) =>
      H * (count < STAMPS ? (count / STAMPS) * FIRST_SCROLL : FIRST_SCROLL + (count / STAMPS - 1) * LOOP_SCROLL);

    const frame = () => {
      raf = 0;
      // The canvas only covers the lower half of the window (see .finale):
      // clip in its own coordinates, measure the scroll in the window's.
      const contentBottom = footer.getBoundingClientRect().top + content.offsetHeight;
      const canvasTop = window.innerHeight - H;
      canvas.style.clipPath = `inset(${Math.max(0, contentBottom - canvasTop).toFixed(1)}px 0 0 0)`;

      // Only scrolling further down adds paint; going back up keeps the canvas.
      const now = Math.max(0, window.innerHeight - contentBottom);
      travel += Math.max(0, now - shown);
      shown = now;

      // Catch up gradually, so the word glides instead of jumping.
      const start = drawn;
      const end = drawn + Math.min(PER_FRAME, Math.ceil((target() - drawn) * 0.08));
      while (drawn < end) stamp(drawn++);
      if (drawn > start) sing(start, drawn);
      if (drawn < target()) schedule();
    };

    const schedule = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      setFont();
    };

    const onResize = () => {
      const count = drawn;
      resize();
      // The canvas was just wiped: paint the most recent copies back.
      for (let i = Math.max(0, count - REPLAY); i < count; i++) stamp(i);
      schedule();
    };

    // Past the last pixel the page no longer scrolls, so read the input itself.
    const overscroll = (delta: number, from: EventTarget | null) => {
      if (!visible || reduced || delta <= 0) return;
      if (from instanceof Element && from.closest('.window, input, textarea')) return;
      if (window.scrollY + window.innerHeight < document.documentElement.scrollHeight - 2) return;
      // A hard flick must not queue up seconds of painting.
      travel = Math.min(travel + delta, distanceFor(drawn + STAMPS / 3));
      schedule();
    };

    const onWheel = (e: WheelEvent) => overscroll(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, e.target);
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? touchY;
      overscroll(touchY - y, e.target);
      touchY = y;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowDown') overscroll(60, e.target);
      else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) overscroll(H * 0.4, e.target);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      canvas.classList.toggle('finale--on', visible);
      if (visible) {
        schedule();
      } else {
        // Leaving the footer resets the drawing for the next visit.
        cancelAnimationFrame(raf);
        raf = 0;
        travel = shown = drawn = 0;
        seed = newSeed();
        strokes = [];
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });

    const passive = { passive: true };
    window.addEventListener('scroll', schedule, passive);
    window.addEventListener('wheel', onWheel, passive);
    window.addEventListener('touchstart', onTouchStart, passive);
    window.addEventListener('touchmove', onTouchMove, passive);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    // Wait for the display face so the first copy is measured with it.
    document.fonts.load(`${WEIGHT} 100px ${FAMILY}`).finally(() => {
      if (!alive) return;
      resize();
      io.observe(footer);
    });

    return () => {
      alive = false;
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [footerRef, contentRef]);

  return <canvas ref={canvasRef} className="finale" aria-hidden />;
};

export default Finale;
