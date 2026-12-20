import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Label } from '../ui/Design';
import hobbiesInterestData from '../../data/hobbies_interest.json';

const HOBBIES = hobbiesInterestData.hobbies as { key: string; href?: string }[];

// Line drawings, 64 x 48, stroked in the current colour. Each comes alive when
// its tag is hovered (see .hobby-tag in index.css).

const checker = Array.from({ length: 12 }, (_, i) => ({ c: i % 4, r: Math.floor(i / 4) })).filter(
  ({ c, r }) => (c + r) % 2 === 0,
);

const ICONS: Record<string, ReactNode> = {
  f1: (
    <>
      <line x1="16" y1="5" x2="16" y2="44" />
      <g className="ic-flag">
        <rect x="16" y="6" width="32" height="18" />
        {checker.map(({ c, r }) => (
          <rect key={`${c}${r}`} className="ic-fill" x={16 + c * 8} y={6 + r * 6} width="8" height="6" />
        ))}
      </g>
    </>
  ),
  mtg: (
    <>
      {['ic-card ic-card--l', 'ic-card ic-card--r', 'ic-card'].map((cls) => (
        <g key={cls} className={cls}>
          <rect className="ic-bg" x="22" y="10" width="20" height="30" rx="2" />
          <rect x="25" y="14" width="14" height="10" />
          <line x1="25" y1="29" x2="39" y2="29" />
          <line x1="25" y1="33" x2="35" y2="33" />
        </g>
      ))}
    </>
  ),
  chess: (
    <>
      <line x1="10" y1="44.5" x2="54" y2="44.5" />
      <g className="ic-pawn">
        <rect className="ic-bg" x="22" y="38" width="20" height="5" />
        <path className="ic-bg" d="M25 38 C26 31 28.5 26 28.5 22 h7 C35.5 26 38 31 39 38 Z" />
        <rect className="ic-bg" x="26.5" y="19" width="11" height="3" />
        <circle className="ic-bg" cx="32" cy="13" r="5.5" />
      </g>
    </>
  ),
  openfront: (
    <>
      <clipPath id="ic-openfront-land">
        <path d="M10 30C8 22 14 12 24 11c8-1 12-5 20-2 8 3 12 11 9 19-3 8-11 12-19 10-8 4-20 2-24-8z" />
      </clipPath>
      {/* Your territory, which spreads over the map on hover. */}
      <g clipPath="url(#ic-openfront-land)">
        <rect className="ic-front" x="6" y="6" width="25" height="36" />
      </g>
      <path d="M10 30C8 22 14 12 24 11c8-1 12-5 20-2 8 3 12 11 9 19-3 8-11 12-19 10-8 4-20 2-24-8z" />
      <path d="M31 10.5c2 8-2 16 2 27.8" />
      <line x1="20" y1="26" x2="20" y2="14" />
      <path className="ic-fill" d="M20 14l8 2.6-8 2.6z" />
    </>
  ),
  travel: (
    <>
      <circle cx="32" cy="24" r="17" />
      <line x1="15" y1="24" x2="49" y2="24" />
      <line x1="17.6" y1="15" x2="46.4" y2="15" />
      <line x1="17.6" y1="33" x2="46.4" y2="33" />
      <ellipse className="ic-meridian" cx="32" cy="24" rx="17" ry="17" />
      <ellipse className="ic-meridian ic-meridian--b" cx="32" cy="24" rx="17" ry="17" />
    </>
  ),
  running: (
    <>
      <rect x="29" y="5" width="6" height="3" />
      <line x1="32" y1="8" x2="32" y2="12" />
      <line x1="43" y1="15" x2="45.5" y2="12.5" />
      <circle cx="32" cy="27" r="15" />
      <line x1="32" y1="14.5" x2="32" y2="17" />
      <line x1="44.5" y1="27" x2="42" y2="27" />
      <line x1="32" y1="39.5" x2="32" y2="37" />
      <line x1="19.5" y1="27" x2="22" y2="27" />
      <g className="ic-hand">
        <line x1="32" y1="27" x2="32" y2="17.5" />
      </g>
      <circle className="ic-fill" cx="32" cy="27" r="1.6" />
    </>
  ),
  skate: (
    <>
      <line className="ic-ground" x1="6" y1="38.5" x2="58" y2="38.5" />
      <g className="ic-board">
        <path className="ic-deck" d="M9 27 C11 24 13 25 16 25 H48 C51 25 53 24 55 27" />
        <line x1="20" y1="26" x2="20" y2="30" />
        <line x1="44" y1="26" x2="44" y2="30" />
        <circle className="ic-bg" cx="20" cy="33.5" r="3.5" />
        <circle className="ic-bg" cx="44" cy="33.5" r="3.5" />
      </g>
    </>
  ),
  theater: (
    <>
      <g transform="translate(25 21)">
        <g className="ic-mask ic-mask--sad">
          <path className="ic-bg" d="M0 -12 C8 -12 11 -6 11 0 C11 8 6 13 0 13 C-6 13 -11 8 -11 0 C-11 -6 -8 -12 0 -12 Z" />
          <path d="M-6.5 -3 q2.5 3 5 0 M1.5 -3 q2.5 3 5 0 M-4.5 8 q4.5 -5 9 0" />
        </g>
      </g>
      <g transform="translate(39 27)">
        <g className="ic-mask ic-mask--happy">
          <path className="ic-bg" d="M0 -12 C8 -12 11 -6 11 0 C11 8 6 13 0 13 C-6 13 -11 8 -11 0 C-11 -6 -8 -12 0 -12 Z" />
          <path d="M-6.5 -2 q2.5 -3 5 0 M1.5 -2 q2.5 -3 5 0 M-5 4 q5 6 10 0" />
        </g>
      </g>
    </>
  ),
  space_news: (
    <>
      <g className="ic-sat">
        <rect x="9" y="22" width="14" height="7" />
        <line x1="13.7" y1="22" x2="13.7" y2="29" />
        <line x1="18.3" y1="22" x2="18.3" y2="29" />
        <rect x="41" y="22" width="14" height="7" />
        <line x1="45.7" y1="22" x2="45.7" y2="29" />
        <line x1="50.3" y1="22" x2="50.3" y2="29" />
        <line x1="23" y1="25.5" x2="27" y2="25.5" />
        <line x1="37" y1="25.5" x2="41" y2="25.5" />
        <rect className="ic-bg" x="27" y="20" width="10" height="11" />
        <line x1="32" y1="20" x2="32" y2="15" />
        <path d="M27 13 Q32 18 37 13" />
      </g>
      <path className="ic-wave" d="M41 9 a6 6 0 0 1 4 5" />
      <path className="ic-wave ic-wave--b" d="M41 4 a11 11 0 0 1 9 10" />
    </>
  ),
};

/** Out-of-work interests: compact tags, each with a small drawing that moves on hover (from portfolio_v2). */
const Hobbies = () => {
  const [t] = useTranslation('global');

  return (
    <div>
      <Label>{t('aboutme.hobbies_title')}</Label>
      <ul className="tags pt-4">
        {HOBBIES.map(({ key, href }) => {
          const content = (
            <>
              <svg className="hobby-tag__icon" viewBox="0 0 64 48" aria-hidden>
                {ICONS[key]}
              </svg>
              {t(`aboutme.hobbies.${key}`)}
            </>
          );
          return href ? (
            <li key={key}>
              <a className="tag hobby-tag" href={href} target="_blank" rel="noopener noreferrer">
                {content}
              </a>
            </li>
          ) : (
            <li key={key} className="tag hobby-tag">
              {content}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default Hobbies;
