// From portfolio_v2.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CloseIcon, WindowIcons } from './ui/Icons';

interface WindowProps {
  id: string;
  title: string;
  variant: 'shell' | 'legal';
  closeLabel: string;
  onClose: () => void;
  draggable?: boolean;
  /** Move focus to the close box on open (for windows without a field). */
  focusClose?: boolean;
  children: ReactNode;
}

/** Retro desktop window: title bar, close box, optional drag by the bar. */
const Window = ({ id, title, variant, closeLabel, onClose, draggable, focusClose, children }: WindowProps) => {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; rect: DOMRect } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (focusClose) closeRef.current?.focus();
  }, [focusClose]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!draggable || !ref.current || (e.target as HTMLElement).closest('button')) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, rect: ref.current.getBoundingClientRect() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    // Keep the whole window on screen.
    const left = Math.min(Math.max(d.rect.left + e.clientX - d.sx, 0), window.innerWidth - d.rect.width);
    const top = Math.min(Math.max(d.rect.top + e.clientY - d.sy, 0), window.innerHeight - d.rect.height);
    setPos({ x: d.ox + left - d.rect.left, y: d.oy + top - d.rect.top });
  };

  return (
    <div
      ref={ref}
      id={id}
      className={`window window--${variant}`}
      role="dialog"
      aria-label={title}
      style={draggable ? { transform: `translate(${pos.x}px, ${pos.y}px)` } : undefined}
    >
      <div
        className="window__bar"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <span className="window__icons">
          <WindowIcons />
        </span>
        <span className="window__title">{title}</span>
        <button ref={closeRef} type="button" className="window__close" onClick={onClose} aria-label={closeLabel}>
          <CloseIcon />
        </button>
      </div>
      <div className="window__body">{children}</div>
    </div>
  );
};

export default Window;
