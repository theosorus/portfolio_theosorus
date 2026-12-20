// From portfolio_v2 (FIG. 2 there, beside "Brain-computer interfaces at CNES"),
// laid out here like an EEG viewer: one labelled trace per electrode, in a
// 16:9 frame, with the active channel in violet.
import { useEffect, useMemo, useRef } from 'react';
import { mulberry32 } from '../../lib/random';

const W = 360;
const H = 202;
/** Left gutter holding the channel names. */
const GUTTER = 30;
const STEP = 4;

interface Channel {
  base: number;
  amp: number;
  center: number;
  spread: number;
  waves: { f: number; p: number; a: number; s: number }[];
}

interface WavesProps {
  seed: number;
  /** Channel names, top to bottom; one trace each. */
  labels: readonly string[];
  /** Index of the highlighted channel. */
  active: number | null;
}

/** Scrolling multi-channel signal, drawn like EEG traces. */
const Waves = ({ seed, labels, active }: WavesProps) => {
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const count = labels.length;

  const channels = useMemo<Channel[]>(() => {
    const r = mulberry32(seed);
    const top = 14;
    const gap = (H - 2 * top) / (count - 1);
    return Array.from({ length: count }, (_, i) => ({
      base: top + i * gap,
      amp: 2.5 + r() * 5,
      center: GUTTER + 30 + r() * (W - GUTTER - 60),
      spread: 30 + r() * 70,
      waves: Array.from({ length: 4 }, (_, k) => ({
        f: (0.02 + r() * 0.05) * (k + 1) * 1.6,
        p: r() * Math.PI * 2,
        a: 1 / (k + 1),
        s: (0.6 + r() * 1.6) * (r() < 0.5 ? -1 : 1),
      })),
    }));
  }, [seed, count]);

  useEffect(() => {
    const draw = (t: number) => {
      channels.forEach((c, i) => {
        const el = paths.current[i];
        if (!el) return;
        let d = '';
        for (let x = GUTTER + 2; x <= W; x += STEP) {
          const env = 0.25 + Math.exp(-((x - c.center) ** 2) / (2 * c.spread ** 2));
          let v = 0;
          for (const w of c.waves) v += w.a * Math.sin(w.f * x + w.p + w.s * t);
          d += `${x === GUTTER + 2 ? 'M' : 'L'}${x} ${(c.base + c.amp * env * v).toFixed(2)}`;
        }
        el.setAttribute('d', d);
      });
    };

    draw(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let visible = false;
    let last = 0;
    const start = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30 fps is plenty for this
      last = now;
      draw((now - start) / 1000);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    });
    if (svgRef.current) io.observe(svgRef.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [channels]);

  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <line className="art-line art-line--faint" x1={GUTTER} y1={0} x2={GUTTER} y2={H} />
      {channels.map((c, i) => (
        <g key={i} className={i === active ? 'wave wave--active' : 'wave'}>
          <text className="wave__label" x={GUTTER - 5} y={c.base} textAnchor="end" dominantBaseline="middle">
            {labels[i]}
          </text>
          <path
            className="art-line"
            ref={(el) => {
              paths.current[i] = el;
            }}
          />
        </g>
      ))}
    </svg>
  );
};

export default Waves;
