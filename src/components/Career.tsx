import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import careerData from '../data/career.json';
import { Label, SectionHeading } from './ui/Design';
import BrainSignals from './BrainSignals';

interface CareerItem {
  start_date: string;
  end_date: string;
  title: string;
  title_en?: string;
  title_fr?: string;
  description?: string;
  description_en?: string;
  description_fr?: string;
  bullets_en?: string[];
  bullets_fr?: string[];
  // Contract type (apprenticeship, internship...): translated, shown after the dates.
  tags: string[];
  // Skills: shown as-is. Use skills_en/skills_fr when a label needs translating.
  skills?: string[];
  skills_en?: string[];
  skills_fr?: string[];
  image: string;
  location: string;
  location_en?: string;
  location_fr?: string;
  report?: string;
  group?: string;
}

// `new Date("September 2026")` parses fine in Chrome but returns Invalid
// Date in Firefox — "Month Year" isn't ISO 8601, so engines are free to
// reject it. career.json stores dates exactly this way, so every ongoing/
// upcoming check silently failed in Firefox. Parse "Month Year" ourselves
// instead of trusting the engine's loose string parsing.
const MONTH_NAMES: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

function parseLooseDate(value: string): Date | null {
  const val = (value || '').trim();
  if (!val) return null;
  const match = val.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const month = MONTH_NAMES[match[1].toLowerCase()];
    if (month !== undefined) return new Date(Number(match[2]), month, 1);
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

const PRESENT_WORDS = ['present', 'présent', 'current', 'now'];
const MONO = { fontFamily: 'var(--font-mono)' };

// Timeline geometry, in px so rail, markers and year labels line up. The year
// column is just wide enough for "2026" in 12px mono, and the marker sits on
// the card's first line (the dates): card padding (20px, 24px from `sm`) +
// half of its 16px line = 28px / 32px. Below `sm` the year column is dropped
// and the rail hugs the edge.
const ITEM_PAD = 'pl-7 sm:pl-[56px]';
const RAIL_X = 'left-[7px] sm:left-[42px]';
const DOT_X = 'left-[3px] sm:left-[38px]';
const DOT_Y = 'top-[24px] sm:top-[28px]';
const YEAR_Y = 'top-[26px]';
const RAIL_START = 'top-[28px] sm:top-[32px]';

// Gap kept between the sticky education column and the viewport: below the
// 56px navbar at the top, a little breathing room at the bottom.
const STICKY_TOP = 80;
const STICKY_BOTTOM = 24;

const Career = () => {
  const { t, i18n } = useTranslation('global');
  const lang = i18n.language?.startsWith('fr') ? 'fr' : 'en';

  // The education column follows the scroll next to the longer experience
  // column. When it is taller than the window, its sticky offset goes
  // negative so it first scrolls until its last card is in view, then sticks,
  // instead of sticking with its bottom cut off.
  const stickyRef = useRef<HTMLDivElement>(null);
  const [stickyTop, setStickyTop] = useState(STICKY_TOP);
  useEffect(() => {
    const el = stickyRef.current;
    if (!el) return;
    const update = () =>
      setStickyTop(Math.min(STICKY_TOP, window.innerHeight - el.offsetHeight - STICKY_BOTTOM));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const getLocalizedField = (item: CareerItem, field: string): string => {
    const localizedKey = `${field}_${lang}` as keyof CareerItem;
    const value =
      item[localizedKey] !== undefined ? item[localizedKey] : item[field as keyof CareerItem];
    return typeof value === 'string' ? value : '';
  };

  const getSkills = (item: CareerItem): string[] =>
    (lang === 'fr' ? item.skills_fr : item.skills_en) ?? item.skills ?? [];

  const formatDate = (dateString: string): string => {
    const val = (dateString || '').trim();
    if (!val || PRESENT_WORDS.includes(val.toLowerCase())) return t('career.present');
    const d = parseLooseDate(val);
    if (d) {
      try {
        return new Intl.DateTimeFormat(i18n.language || 'en', {
          month: 'short',
          year: 'numeric',
        })
          .format(d)
          .replace('.', '');
      } catch {
        return val;
      }
    }
    return val;
  };

  const startYear = (item: CareerItem): string => {
    const d = parseLooseDate(item.start_date);
    return d ? String(d.getFullYear()) : '';
  };

  const isUpcoming = (startDate: string): boolean => {
    const d = parseLooseDate(startDate);
    return d !== null && d.getTime() > Date.now();
  };

  const isOngoing = (item: CareerItem): boolean => {
    if (isUpcoming(item.start_date)) return false;
    const v = (item.end_date || '').toLowerCase();
    if (v === '' || PRESENT_WORDS.includes(v)) return true;
    const d = parseLooseDate(item.end_date);
    return d !== null && d.getTime() > Date.now();
  };

  const renderItem = (item: CareerItem, index: number, list: CareerItem[]) => {
    const id = `${item.group}-${item.start_date}-${item.title}`;
    const bullets = lang === 'fr' ? item.bullets_fr : item.bullets_en;
    const description = getLocalizedField(item, 'description');
    const title = getLocalizedField(item, 'title');
    const location = getLocalizedField(item, 'location');
    const skills = getSkills(item);
    const start = formatDate(item.start_date);
    const end = formatDate(item.end_date);
    const ongoing = isOngoing(item);
    const upcoming = isUpcoming(item.start_date);
    // Dates open the card, followed by the contract type; "ongoing" and
    // "upcoming" are chips after them.
    const datesLine = [`${start} – ${end}`, ...item.tags.map((tag) => t(`career.tags.${tag}`))].join(' · ');

    const isFirst = index === 0;
    const isLast = index === list.length - 1;
    const year = startYear(item);
    const showYear = isFirst || year !== startYear(list[index - 1]);

    // Each item draws its own slice of the rail so consecutive slices join
    // into one line; the slice is accent-coloured while the entry is ongoing.
    // Full class names only: Tailwind can't see interpolated ones.
    const railShape = isLast
      ? `${RAIL_START} h-24 bg-gradient-to-b to-transparent ${ongoing ? 'from-accent/70' : 'from-white/[0.18]'}`
      : `${isFirst ? RAIL_START : 'top-0'} bottom-0 ${ongoing ? 'bg-accent/70' : 'bg-white/[0.18]'}`;

    return (
      <li key={id} className={`relative ${ITEM_PAD} ${isLast ? '' : 'pb-5'}`}>
        <span aria-hidden className={`absolute ${RAIL_X} w-px ${railShape}`} />

        {showYear && year && (
          <span
            className={`hidden sm:block absolute left-0 ${YEAR_Y} w-[30px] text-right text-xs leading-none ${
              ongoing ? 'text-accent' : 'text-fg-muted'
            }`}
            style={MONO}
          >
            {year}
          </span>
        )}

        {/* Square marker, like the squares used across the page. */}
        <span
          aria-hidden
          className={`absolute ${DOT_X} ${DOT_Y} h-[9px] w-[9px] ring-4 ring-bg ${
            ongoing ? 'bg-accent outline outline-1 outline-fg' : 'bg-bg border border-fg-muted'
          }`}
        />

        {/* An entry in progress keeps its accent bar on the left edge. */}
        <article
          className={`panel p-5 sm:p-6 ${
            ongoing ? 'before:absolute before:-left-px before:-top-px before:-bottom-px before:w-[3px] before:bg-accent' : ''
          }`}
        >
          <p className="mono flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] uppercase leading-4 text-fg-muted">
            <span className="tabular-nums">{datesLine}</span>
            {ongoing && <span className="status">{t('career.ongoing')}</span>}
            {upcoming && <span className="status status--soon">{t('career.upcoming')}</span>}
          </p>

          <header className="mt-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h4 className="entry-title text-fg">{title}</h4>
              <p className="mt-1.5 text-[15px] leading-5 tracking-[-0.01em] text-fg-muted">{location}</p>
            </div>
            {item.image && (
              <img
                src={item.image}
                alt=""
                width={44}
                height={44}
                loading="lazy"
                className="h-11 w-11 flex-shrink-0 rounded-[2px] border border-white/[0.16] bg-white object-contain p-1"
              />
            )}
          </header>

          {bullets && bullets.length > 0 && (
            <ul className="bullets mt-5">
              {bullets.map((b, i) => (
                <li key={i}>
                  <span aria-hidden className="square" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}

          {!bullets && description && (
            <p className="mt-5 text-[15.5px] leading-[1.3] tracking-[-0.01em] text-fg-muted">{description}</p>
          )}

          {(skills.length > 0 || item.report) && (
            <div className="mt-5 flex flex-wrap items-center gap-1">
              {skills.map((skill) => (
                <span key={skill} className="tag text-fg-muted">
                  {skill}
                </span>
              ))}
              {item.report && (
                <a href={item.report} download className="text-link ml-auto pl-2">
                  {t('career.download_report')} ↗
                </a>
              )}
            </div>
          )}
        </article>
      </li>
    );
  };

  const items = careerData as CareerItem[];
  const experience = items.filter((i) => i.group !== 'education');
  const education = items.filter((i) => i.group === 'education');

  const renderColumn = (label: string, list: CareerItem[]) => (
    <div>
      <div className={`mb-5 ${ITEM_PAD}`}>
        <Label action={String(list.length).padStart(2, '0')}>{label}</Label>
      </div>
      <ol>{list.map((item, index) => renderItem(item, index, list))}</ol>
    </div>
  );

  return (
    <section
      id="career"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 md:py-24"
    >
      <SectionHeading title={t('career.title')} index="02" />

      {/* Two columns, experience 7 : 5 education. From 85rem (1360px) the experience
          timeline hangs in the left margin (cards start on the heading's
          edge) and the split moves to 13 : 11, so education gets the extra
          width while experience stays as wide as before. */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-6 min-[85rem]:-ml-[56px] min-[85rem]:grid-cols-[13fr_11fr]">
        <div className="min-w-0 lg:col-span-7 min-[85rem]:col-span-1">
          {renderColumn(t('career.experience_title'), experience)}
        </div>
        <div className="min-w-0 lg:col-span-5 min-[85rem]:col-span-1">
          <div ref={stickyRef} className="lg:sticky" style={{ top: stickyTop }}>
            {renderColumn(t('career.education_title'), education)}
            {/* Fills the room left beside the longer experience column. */}
            <BrainSignals className={`mt-10 hidden lg:block ${ITEM_PAD}`} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Career;
