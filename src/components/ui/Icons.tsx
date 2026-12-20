// Small line icons drawn on a 12 or 14px grid, stroked with currentColor
// (from portfolio_v2).

export const TerminalIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
    <rect x="1.5" y="1.5" width="11" height="11" />
    <path d="M4 5l2 2-2 2M7.5 9.5h2.5" />
  </svg>
);

export const SlidersIcon = () => (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
    <path d="M1.5 3.5h11M1.5 7h11M1.5 10.5h11" />
    <rect x="8" y="2" width="2" height="3" fill="var(--frame)" />
    <rect x="3.5" y="5.5" width="2" height="3" fill="var(--frame)" />
    <rect x="7" y="9" width="2" height="3" fill="var(--frame)" />
  </svg>
);

export const ArrowUpRight = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
    <path d="M2.5 9.5l7-7M3.5 2.5h6v6" />
  </svg>
);

export const ArrowRight = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
    <path d="M1 6h10M6.5 1.5L11 6l-4.5 4.5" />
  </svg>
);

export const ArrowDown = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
    <path d="M6 1v10M1.5 6.5L6 11l4.5-4.5" />
  </svg>
);

export const ArrowUp = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
    <path d="M6 11V1M1.5 5.5L6 1l4.5 4.5" />
  </svg>
);

export const DownloadIcon = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
    <path className="icon-shift icon-shift--down" d="M6 1v6.8M3 4.9l3 3 3-3" />
    <path d="M1.2 10.6h9.6" />
  </svg>
);

export const StarIcon = () => (
  <svg className="star-icon" viewBox="0 0 16 16" aria-hidden>
    <path d="M8 1.4L9.76 6.17 14.85 6.38 10.85 9.53 12.23 14.42 8 11.6 3.77 14.42 5.15 9.53 1.15 6.38 6.24 6.17Z" />
  </svg>
);

export const CloseIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
  </svg>
);

export const WindowIcons = () => (
  <svg width="34" height="14" viewBox="0 0 34 14" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
    <rect x="1.5" y="1.5" width="11" height="11" />
    <path d="M1.5 7h11M7 1.5v11" />
    <rect x="17.5" y="1.5" width="11" height="11" />
    <rect x="20" y="4" width="6" height="6" fill="currentColor" />
  </svg>
);
