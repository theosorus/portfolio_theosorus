import { useEffect, useRef } from 'react';

/** Must match --tile in index.css. */
const TILE = 120;
/** How fast the crosses drift compared with the page (0 = fixed, 1 = with the page). */
const PARALLAX = 0.3;

/**
 * Fixed layer behind the page: a grid of faint "+" marks that drifts slower
 * than the content when scrolling, and lights up in violet around the mouse.
 * Purely decorative; nothing here runs during the prerender.
 */
const Backdrop = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let mx = -999;
    let my = -999;

    const apply = () => {
      raf = 0;
      // Moving by whole tiles changes nothing, so the layer only ever moves by less than one.
      const shift = reduced ? 0 : (window.scrollY * PARALLAX) % TILE;
      el.style.setProperty('--shift', `${-shift}px`);
      // The lit layer moves with the grid: pointer position in its own coordinates.
      el.style.setProperty('--mx', `${mx}px`);
      el.style.setProperty('--my', `${my + shift}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      schedule();
    };
    const onLeave = () => {
      mx = -999;
      my = -999;
      schedule();
    };

    apply();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', schedule, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', schedule);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={ref} className="backdrop" aria-hidden>
      <div className="backdrop__grid" />
      <div className="backdrop__grid backdrop__grid--lit" />
    </div>
  );
};

export default Backdrop;
