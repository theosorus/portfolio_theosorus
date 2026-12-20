// Animated pixel-art favicon, from portfolio_v2: a ringed planet with a faint T,
// highlights going round the ring, a moon in orbit and twinkling stars.
// Drawn on a 16 x 16 grid so every pixel lands on a pixel of the tab icon.

const SIZE = 16;
const CX = 8;
const CY = 8;
const RADIUS = 4.4;
const RING_X = 7.4;
const RING_Y = 2.3;
const TILT = -0.4;
/** Time between two frames, in ms (browsers slow this down in background tabs). */
const FRAME_MS = 125;
/** Moment drawn when motion is reduced, and in public/favicon.svg. */
export const STILL = 0.37;

/** Stars around the planet. */
const DUST = [
  [1, 2],
  [13, 1],
  [3, 13],
  [14, 12],
  [11, 14],
  [1, 8],
  [6, 1],
  [15, 5],
] as const;
/** The small T on the planet, barely darker than it. */
const T_SMALL = [
  [6, 6],
  [7, 6],
  [8, 6],
  [9, 6],
  [7, 7],
  [8, 7],
  [7, 8],
  [8, 8],
] as const;

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Relative luminance of a #rrggbb colour, 0 (black) to 1 (white). */
export const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

interface Pixel {
  x: number;
  y: number;
  ring: boolean;
  /** For ring pixels: angle around the ring, used to move the highlights. */
  angle: number;
}

let shape: Pixel[] | null = null;

/** Planet and ring, drawn once as vectors and snapped to the grid. */
function shapeOf(): Pixel[] {
  if (shape) return shape;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  // Back half of the ring, the planet over it, then the front half.
  const half = (back: boolean) => {
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(TILT);
    ctx.beginPath();
    ctx.ellipse(0, 0, RING_X, RING_Y, 0, back ? Math.PI : 0, back ? 2 * Math.PI : Math.PI);
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  };
  half(true);
  ctx.fillStyle = '#ff0000';
  ctx.beginPath();
  ctx.arc(CX, CY, RADIUS, 0, Math.PI * 2);
  ctx.fill();
  half(false);

  const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  shape = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (data[i * 4 + 3]! < 115) continue;
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    const ring = data[i * 4 + 1]! > data[i * 4]!;
    const dx = x + 0.5 - CX;
    const dy = y + 0.5 - CY;
    const lx = dx * Math.cos(-TILT) - dy * Math.sin(-TILT);
    const ly = dx * Math.sin(-TILT) + dy * Math.cos(-TILT);
    shape.push({ x, y, ring, angle: Math.atan2(ly / RING_Y, lx / RING_X) });
  }
  return shape;
}

/** The favicon at time `t` (seconds), as SVG, for a theme swatch [background, text, accent]. */
export function faviconSvg(t: number, [bg, fg, accent]: readonly string[]) {
  const [tile, ink] = luminance(bg!) < luminance(fg!) ? [bg!, fg!] : [fg!, bg!];
  const px = (x: number, y: number, fill: string, opacity = 1) =>
    `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"${opacity < 1 ? ` opacity="${opacity.toFixed(2)}"` : ''}/>`;

  let body = `<rect width="${SIZE}" height="${SIZE}" fill="${tile}"/>`;
  const pixels = shapeOf();
  for (const p of pixels) {
    if (!p.ring) {
      body += px(p.x, p.y, ink);
      continue;
    }
    // Highlights travelling round the ring, in three soft steps.
    const glow = Math.cos(3 * (p.angle + t * 2.2));
    body += px(p.x, p.y, accent!, glow > 0.35 ? 1 : glow > -0.35 ? 0.85 : 0.7);
  }
  for (const [x, y] of T_SMALL) {
    if (pixels.some((p) => p.x === x && p.y === y && !p.ring)) body += px(x, y, tile, 0.22);
  }
  DUST.forEach(([x, y], i) => {
    body += px(x, y, i % 3 ? ink : accent!, 0.25 + 0.75 * Math.abs(Math.sin(t * (1.5 + hash(i) * 2) + i)));
  });

  // The moon runs along the ring and hides while it passes behind the planet.
  const a = t * 1.6;
  const ex = RING_X * Math.cos(a);
  const ey = RING_Y * Math.sin(a);
  const mx = CX + ex * Math.cos(TILT) - ey * Math.sin(TILT);
  const my = CY + ex * Math.sin(TILT) + ey * Math.cos(TILT);
  if (!(Math.sin(a) < 0 && Math.hypot(mx - CX, my - CY) < RADIUS + 0.3)) {
    const x = Math.round(mx - 0.5);
    const y = Math.round(my - 0.5);
    if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) body += px(x, y, ink);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" shape-rendering="crispEdges">${body}</svg>`;
}

let colors: readonly string[] | null = null;
let timer = 0;

/**
 * Still icon when motion is reduced, and on touch screens: phones barely show a
 * tab icon, and redrawing it eight times a second costs battery for nothing.
 */
const still = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(pointer: coarse)').matches;

const draw = () => {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link || !colors) return;
  link.href = `data:image/svg+xml,${encodeURIComponent(faviconSvg(still() ? STILL : performance.now() / 1000, colors))}`;
};

/** Paints the favicon in a theme's swatch and keeps it moving, unless it should stay still. */
export function setFaviconColors(swatch: readonly string[]) {
  colors = swatch;
  draw();
  if (timer || still()) return;
  const loop = () => {
    timer = window.setTimeout(() => {
      draw();
      loop();
    }, FRAME_MS);
  };
  loop();
}

/** The site's colours: background, text, accent (see index.css). */
const SWATCH = ['#03224c', '#f1f3f8', '#a78bfa'] as const;

/** Starts the favicon in the site's colours; public/favicon.svg shows until then. */
export const startFavicon = () => setFaviconColors(SWATCH);
