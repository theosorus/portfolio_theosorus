import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import careerData from '../data/career.json';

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

// Timeline geometry, in px so rail, dots and year labels line up. The year
// column is just wide enough for "2026" in 12px mono, and the marker sits on
// the card title's first line: card padding (24px, 28px from `sm`) + half of
// the 28px title line = 38px / 42px. Below `sm` the year column is dropped and
// the rail hugs the edge.
const ITEM_PAD = 'pl-7 sm:pl-[56px]';
const RAIL_X = 'left-[7px] sm:left-[42px]';
const DOT_X = 'left-[3px] sm:left-[38px]';
const DOT_Y = 'top-[34px] sm:top-[38px]';
const YEAR_Y = 'top-[36px]';
const RAIL_START = 'top-[38px] sm:top-[42px]';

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
    // Dates sit at the bottom right of the card, followed by the contract
    // type and, for an entry that hasn't started yet, "upcoming".
    const datesLine = [
      `${start} – ${end}`,
      ...item.tags.map((tag) => t(`career.tags.${tag}`)),
      ...(upcoming ? [t('career.upcoming')] : []),
    ].join(' · ');

    const isFirst = index === 0;
    const isLast = index === list.length - 1;
    const year = startYear(item);
    const showYear = isFirst || year !== startYear(list[index - 1]);

    // Each item draws its own slice of the rail so consecutive slices join
    // into one line; the slice is accent-coloured while the entry is ongoing.
    // Full class names only: Tailwind can't see interpolated ones.
    const railShape = isLast
      ? `${RAIL_START} h-24 bg-gradient-to-b to-transparent ${ongoing ? 'from-accent/70' : 'from-white/[0.15]'}`
      : `${isFirst ? RAIL_START : 'top-0'} bottom-0 ${ongoing ? 'bg-accent/70' : 'bg-white/[0.15]'}`;

    return (
      <li key={id} className={`relative ${ITEM_PAD} ${isLast ? '' : 'pb-5'}`}>
        <span aria-hidden className={`absolute ${RAIL_X} w-px ${railShape}`} />

        {showYear && year && (
          <span
            className={`hidden sm:block absolute left-0 ${YEAR_Y} w-[30px] text-right text-xs leading-none font-medium ${
              ongoing ? 'text-accent' : 'text-fg-muted'
            }`}
            style={MONO}
          >
            {year}
          </span>
        )}

        <span
          aria-hidden
          className={`absolute ${DOT_X} ${DOT_Y} h-[9px] w-[9px] rounded-full ring-4 ring-bg ${
            ongoing ? 'bg-accent' : 'bg-bg border border-fg-muted'
          }`}
        />

        <article className="rounded-2xl bg-white p-6 text-gray-900 shadow-sm sm:p-7">
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h4 className="text-lg leading-7 font-semibold text-gray-900">{title}</h4>
              <p className="mt-0.5 text-[15px] leading-6 font-medium text-gray-600">{location}</p>
            </div>
            {item.image && (
              <img
                src={item.image}
                alt=""
                width={44}
                height={44}
                loading="lazy"
                className="h-11 w-11 flex-shrink-0 rounded-lg object-contain"
              />
            )}
          </header>

          {bullets && bullets.length > 0 && (
            <ul className="mt-5 space-y-2.5 text-[15px] leading-relaxed text-gray-700">
              {bullets.map((b, i) => (
                <li key={i} className="flex gap-3">
                  <span aria-hidden className="mt-[0.7em] h-1 w-1 flex-shrink-0 rounded-full bg-gray-400" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}

          {!bullets && description && (
            <p className="mt-5 text-[15px] leading-relaxed text-gray-700">{description}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            {skills.map((skill) => (
              <span
                key={skill}
                className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-700"
                style={MONO}
              >
                {skill}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-3 pl-2">
              {item.report && (
                <a
                  href={item.report}
                  download
                  className="rounded-md border border-gray-200 px-2.5 py-1 text-xs text-gray-700 transition-colors hover:border-gray-400 hover:text-gray-900"
                  style={MONO}
                >
                  {t('career.download_report')} ↗
                </a>
              )}
              <span className="whitespace-nowrap text-[13px] tabular-nums text-gray-500">{datesLine}</span>
            </span>
          </div>
        </article>
      </li>
    );
  };

  const items = careerData as CareerItem[];
  const experience = items.filter((i) => i.group !== 'education');
  const education = items.filter((i) => i.group === 'education');

  const renderColumn = (label: string, list: CareerItem[]) => (
    <div>
      <h3
        className={`mb-4 text-xs uppercase tracking-wider text-fg-dim ${ITEM_PAD}`}
        style={MONO}
      >
        {label}
      </h3>
      <ol>{list.map((item, index) => renderItem(item, index, list))}</ol>
    </div>
  );

  return (
    <section
      id="career"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 md:py-24"
    >
      <h2
        className="text-2xl md:text-3xl mb-8"
        style={{ fontFamily: 'var(--font-domine)' }}
      >
        {t('career.title')}
      </h2>
      <div className="border-t border-white/[0.10]" />

      {/* Two columns, experience 7 : 5 education. From 85rem (1360px) the experience
          timeline hangs in the left margin (cards start on the heading's
          edge) and the split moves to 13 : 11, so education gets the extra
          width while experience stays as wide as before. */}
      <div className="grid grid-cols-1 gap-12 pt-10 lg:grid-cols-12 lg:gap-6 min-[85rem]:-ml-[56px] min-[85rem]:grid-cols-[13fr_11fr]">
        <div className="min-w-0 lg:col-span-7 min-[85rem]:col-span-1">
          {renderColumn(t('career.experience_title'), experience)}
        </div>
        <div className="min-w-0 lg:col-span-5 min-[85rem]:col-span-1">
          <div ref={stickyRef} className="lg:sticky" style={{ top: stickyTop }}>
            {renderColumn(t('career.education_title'), education)}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Career;
