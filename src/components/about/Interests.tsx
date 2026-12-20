import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Fig, Label } from '../ui/Design';
import InterestArt, { type InterestKey } from '../art/InterestArt';
import hobbiesInterestData from '../../data/hobbies_interest.json';

const KEYS = hobbiesInterestData.interests.map(({ key }) => key as InterestKey);
/** Time each illustration stays on screen when nobody points at the list, in ms. */
const CYCLE = 5000;

/**
 * Interests list beside an animated drawing: the one pointed at, or each in
 * turn (from portfolio_v2). On wide screens the rows stretch to the height of
 * the figure.
 */
const Interests = () => {
  const [t] = useTranslation('global');
  const [hover, setHover] = useState<InterestKey | null>(null);
  const [turn, setTurn] = useState(0);
  const active = hover ?? KEYS[turn];

  useEffect(() => {
    if (hover || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setTurn((i) => (i + 1) % KEYS.length), CYCLE);
    return () => window.clearInterval(id);
  }, [hover]);

  // When the pointer leaves, carry on from the one it was on.
  const release = () => {
    if (hover) setTurn(KEYS.indexOf(hover));
    setHover(null);
  };

  return (
    <div>
      <Label>{t('aboutme.interest_title')}</Label>
      <div className="grid gap-6 pt-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
        <ul className="link-rows flex flex-col" onPointerLeave={release}>
          {KEYS.map((key, i) => (
            <li key={key} className="flex flex-1">
              <button
                type="button"
                className={`link-row interest-row${active === key ? ' is-active' : ''}`}
                aria-pressed={active === key}
                onPointerEnter={() => setHover(key)}
                onFocus={() => setHover(key)}
                onBlur={release}
                onClick={() => setHover(key)}
              >
                <span className="w-5 flex-none text-[11px] text-fg-dim">{String(i + 1).padStart(2, '0')}</span>
                <span className="square" aria-hidden />
                <span className="link-row__name">{t(`aboutme.interests.${key}`)}</span>
                <span className="link-row__detail hidden sm:block">
                  {t(`aboutme.interests_detail.${key}`, { defaultValue: '' })}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {/* The drawings need about 480 x 240 px: on phones the frame bleeds into
            the card's padding and gets taller. */}
        <Fig
          caption={`FIG. 3 · ${t(`aboutme.interests.${active}`)}`}
          className="max-sm:-mx-3"
          bodyClassName="aspect-[3/2] sm:aspect-[2/1]"
        >
          <InterestArt active={active} />
        </Fig>
      </div>
    </div>
  );
};

export default Interests;
