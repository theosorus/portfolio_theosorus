import type { CSSProperties, ReactNode } from 'react';
import { SlidersIcon, TerminalIcon } from './Icons';

// Small pieces of the portfolio_v2 design language, shared by every section.

/** A row of "+" registration marks at the given horizontal positions (in %). */
export const Crosses = ({ at = [0, 100] }: { at?: number[] }) => (
  <div className="cross-row" aria-hidden>
    {at.map((x) => (
      <span key={x} className="cross" style={{ left: `${x}%` }} />
    ))}
  </div>
);

/** Hairline with a cross at each end (and wherever `at` says). */
export const Rule = ({ at = [0, 100], className = '' }: { at?: number[]; className?: string }) => (
  <div className={`rule ${className}`}>
    <Crosses at={at} />
  </div>
);

/** "/ LABEL" header with a hairline under it and an optional note on the right. */
export const Label = ({
  children,
  action,
  as: Tag = 'h3',
  className = '',
}: {
  children: ReactNode;
  action?: ReactNode;
  as?: 'h2' | 'h3' | 'div';
  className?: string;
}) => (
  <div className={`label ${className}`}>
    <Tag className="label__text">{children}</Tag>
    {action && <span className="label__action">{action}</span>}
  </div>
);

/** Section title in Domine, with an optional count in superscript, an index on the right and a rule under it. */
export const SectionHeading = ({ title, count, index }: { title: string; count?: number; index: string }) => (
  <header className="mb-8 sm:mb-10">
    <div className="mb-5 flex items-end justify-between gap-6 sm:mb-6">
      <h2 className="section-title">
        {title}
        {count !== undefined && <sup>({count})</sup>}
      </h2>
      <span className="section-index pb-1">/ {index}</span>
    </div>
    <Rule />
  </header>
);

interface FigProps {
  /** Text of the title bar, between brackets. */
  caption: string;
  children: ReactNode;
  /** Aspect ratio of the picture area, e.g. "2 / 3". */
  ratio?: string;
  /** Content under the picture, inside the frame. */
  footer?: ReactNode;
  /** Replaces the sliders icon at the right of the bar. */
  barEnd?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** Window-like frame around a drawing or a picture: "[ FIG. n ]". */
export const Fig = ({ caption, children, ratio, footer, barEnd, className = '', bodyClassName = '' }: FigProps) => (
  <figure className={`fig ${className}`}>
    <div className="fig__bar">
      <span className="fig__icon">
        <TerminalIcon />
      </span>
      <span className="fig__caption">[ {caption} ]</span>
      {barEnd ?? (
        <span className="fig__icon">
          <SlidersIcon />
        </span>
      )}
    </div>
    <div className={`fig__body ${bodyClassName}`} style={ratio ? ({ aspectRatio: ratio } as CSSProperties) : undefined}>
      {children}
    </div>
    {footer && <div className="fig__foot">{footer}</div>}
  </figure>
);
