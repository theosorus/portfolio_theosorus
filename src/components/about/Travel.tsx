import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Fig, Label } from '../ui/Design';
import Globe from '../art/Globe';
import { HOME, TRAVELS } from '../../data/travels';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Countries visited: a dotted globe beside the list; pointing at either one
 * turns the globe towards the trip from Toulouse (from portfolio_v2).
 */
const Travel = () => {
  const [t] = useTranslation('global');
  // Pointer or focus on a row or a marker, and a row chosen by click or tap.
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const active = hover ?? pinned;
  const place = active === null ? null : TRAVELS[active];
  const name = (key: string) => t(`aboutme.travel.places.${key}.name`);

  return (
    <div className="flex h-full flex-col">
      <Label action={`${TRAVELS.length} ${t('aboutme.travel.countries')}`}>{t('aboutme.travel.title')}</Label>

      <div className="grid flex-1 grid-cols-1 gap-5 pt-4 min-[480px]:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <Fig
          caption={`FIG. 4 · ${place ? name(place.key) : t('aboutme.travel.globe')}`}
          ratio="1 / 1"
          className="w-full max-w-[18rem] self-start"
        >
          <Globe places={TRAVELS} home={HOME} active={active} onPoint={setHover} />
        </Fig>

        <ol
          className="travel__list grid grid-cols-2 gap-x-4 min-[480px]:flex"
          onPointerLeave={() => setHover(null)}
        >
          {TRAVELS.map((p, i) => (
            <li key={p.key}>
              <button
                type="button"
                className={`travel__row${active === i ? ' is-active' : ''}`}
                aria-pressed={pinned === i}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => setPinned(pinned === i ? null : i)}
              >
                <span className="travel__n">{pad(i + 1)}</span>
                {name(p.key)}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <p className="typeline travel__caption mt-4" aria-live="polite">
        <span className="square" aria-hidden />
        <span>{place ? t(`aboutme.travel.places.${place.key}.detail`) : t('aboutme.travel.intro')}</span>
      </p>
    </div>
  );
};

export default Travel;
