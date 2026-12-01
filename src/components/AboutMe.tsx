import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Download, Eye, Github, Linkedin, Mail } from 'lucide-react';
import hobbiesInterestData from '../data/hobbies_interest.json';
import projectsData from '../data/projects.json';
import careerData from '../data/career.json';
import { useCV } from '../hooks/useCV';
import { useAge } from '../hooks/useAge';

const MONO = { fontFamily: 'var(--font-mono)' };
const DOMINE = { fontFamily: 'var(--font-domine)' };
const EMAIL = 'theocastillo@yahoo.com';

const LINKS = [
  { name: 'GitHub', handle: 'theosorus', href: 'https://github.com/theosorus', icon: <Github size={16} strokeWidth={1.5} /> },
  { name: 'LinkedIn', handle: 'theo-castillo', href: 'https://www.linkedin.com/in/theo-castillo/', icon: <Linkedin size={16} strokeWidth={1.5} /> },
  {
    name: 'Hugging Face',
    handle: 'Gazeux33',
    href: 'https://huggingface.co/Gazeux33',
    icon: <img src="/icons/huggingface-color.png" alt="" width={16} height={16} className="h-4 w-4 object-contain" />,
  },
  {
    name: 'Kaggle',
    handle: 'gazeux330000',
    href: 'https://www.kaggle.com/gazeux330000',
    icon: <img src="/icons/kaggle.png" alt="" width={16} height={16} className="h-4 w-4 object-contain" />,
  },
];

// What I'm doing right now, one line per organisation, with its logo.
const NOW = [
  { key: 'cnes', org: 'CNES', logo: '/career/cnes.png' },
  { key: 'tolosat', org: 'TOLOSAT', logo: '/career/tolosat_logo.jpg' },
  { key: 'n7', org: 'ENSEEIHT', logo: '/career/n7.jpg' },
];

const pad = (n: number) => String(n).padStart(2, '0');

// Figures under the intro, counted from the data so they stay current.
const STATS = [
  { key: 'projects', value: projectsData.projects.length },
  { key: 'experiences', value: careerData.filter((c) => c.group !== 'education').length },
  { key: 'hackathons', value: projectsData.projects.filter((p) => p.type === 'Hackathon').length },
];

const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-white/[0.08] bg-white/[0.04] p-5 sm:p-6 ${className}`}>
    {children}
  </div>
);

const Label = ({ children }: { children: ReactNode }) => (
  <h3 className="mb-4 text-xs text-fg-dim" style={MONO}>
    {children}
  </h3>
);

const AboutMe = () => {
  const [t] = useTranslation('global');
  const { download, view } = useCV();
  const { age, countdown } = useAge();
  const [emailCopied, setEmailCopied] = useState(false);

  const handleEmailCopy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = EMAIL;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 1500);
  };

  const { interests, hobbies } = hobbiesInterestData as {
    interests: { key: string }[];
    hobbies: { key: string; emoji?: string }[];
  };

  const linkRow =
    'group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] text-fg transition-colors hover:bg-white/[0.05]';

  return (
    <section
      id="about-me"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 md:py-24"
    >
      <h2 className="text-2xl md:text-3xl mb-8" style={DOMINE}>
        {t('aboutme.section_title')}
      </h2>
      <div className="border-t border-white/[0.10]" />

      <div className="grid grid-cols-1 gap-4 pt-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
        {/* Who: photo, intro, live age, CV */}
        <Card className="flex flex-col gap-6 sm:flex-row md:col-span-2 lg:col-span-6">
          <img
            src="/island.webp"
            alt="Théo Castillo"
            width={900}
            height={808}
            loading="lazy"
            className="aspect-[4/5] w-full rounded-xl object-cover sm:w-[42%] sm:flex-shrink-0"
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="text-xl leading-snug text-fg" style={DOMINE}>
              {t('aboutme.description_before_age')} <span className="text-accent">{age} {t('aboutme.years_old')}</span>,{' '}
              {t('aboutme.description_after_age')}
            </p>
            <p className="mt-3 text-xs leading-5 text-fg-dim tabular-nums" style={MONO}>
              {age + 1} {t('aboutme.years_old')} {t('aboutme.countdown_in')} {countdown.days}
              {t('aboutme.countdown_days')} {pad(countdown.hours)}h{pad(countdown.minutes)}m{pad(countdown.seconds)}s
            </p>

            <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-5">
              {STATS.map((stat) => (
                <div key={stat.key} className="flex flex-col-reverse gap-1.5">
                  <dt className="text-xs text-fg-dim" style={MONO}>
                    {t(`aboutme.stats.${stat.key}`)}
                  </dt>
                  <dd className="text-[28px] leading-none text-fg tabular-nums" style={DOMINE}>
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap gap-2 text-sm sm:mt-auto sm:pt-6" style={MONO}>
              <button
                type="button"
                onClick={download}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-fg px-4 text-bg transition-colors hover:bg-white"
              >
                <Download size={16} strokeWidth={1.5} />
                cv
              </button>
              <button
                type="button"
                onClick={view}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 text-fg transition-colors hover:border-white/[0.24] hover:bg-white/[0.07]"
              >
                <Eye size={16} strokeWidth={1.5} />
                {t('aboutme.view_cv')}
              </button>
            </div>
          </div>
        </Card>

        {/* Now */}
        <Card className="lg:col-span-3">
          <Label>{t('aboutme.working_on_title')}</Label>
          <ul className="space-y-4">
            {NOW.map((item) => (
              <li key={item.key} className="flex items-start gap-3">
                <img
                  src={item.logo}
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  className="h-8 w-8 flex-shrink-0 rounded-md bg-white object-contain p-0.5"
                />
                <div className="min-w-0">
                  <p className="text-[15px] leading-6 font-medium text-fg">{item.org}</p>
                  <p className="text-sm leading-5 text-fg-muted">{t(`aboutme.now.${item.key}`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Next */}
        <Card className="lg:col-span-3">
          <Label>{t('aboutme.future_title')}</Label>
          <p className="text-lg leading-relaxed text-fg" style={DOMINE}>
            {t('aboutme.future_description')}
          </p>
        </Card>

        {/* Interests and hobbies in one card. Interests: accent dot, name in
            Domine, what it means on the right (no numbering: not a ranking).
            Hobbies follow as one line of type with accent slashes. */}
        <Card className="md:col-span-2 lg:col-span-7">
          <Label>{t('aboutme.interest_title')}</Label>
          <ul>
            {interests.map(({ key }) => (
              <li
                key={key}
                className="grid grid-cols-[6px_minmax(0,1fr)] items-baseline gap-x-3 border-t border-white/[0.06] py-3 first:border-t-0 first:pt-0 sm:grid-cols-[6px_minmax(0,1fr)_auto]"
              >
                <span aria-hidden className="h-1.5 w-1.5 self-center rounded-full bg-accent/70" />
                <span className="text-[17px] leading-6 text-fg" style={DOMINE}>
                  {t(`aboutme.interests.${key}`)}
                </span>
                <span className="col-start-2 text-[13px] leading-5 text-fg-dim sm:col-start-3 sm:text-right">
                  {t(`aboutme.interests_detail.${key}`, { defaultValue: '' })}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <Label>{t('aboutme.hobbies_title')}</Label>
            {/* Each item carries its "/" in a 28px left gutter and the row is
                shifted 28px left inside an overflow-hidden box, so the item
                that starts a line has its slash clipped. */}
            <div className="overflow-hidden">
              <ul className="-ml-7 flex flex-wrap items-baseline gap-y-1 text-lg leading-relaxed text-fg" style={DOMINE}>
                {hobbies.map(({ key }) => (
                  <li
                    key={key}
                    className="relative whitespace-nowrap pl-7 before:absolute before:left-[10px] before:text-accent/70 before:content-['/']"
                  >
                    {t(`aboutme.hobbies.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        {/* Links */}
        <Card className="md:col-span-2 lg:col-span-5">
          <Label>{t('aboutme.all_links')}</Label>
          <ul className="-mx-3 space-y-0.5">
            {LINKS.map((link) => (
              <li key={link.name}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkRow}>
                  <span className="flex w-5 flex-shrink-0 justify-center text-fg-muted">{link.icon}</span>
                  <span className="group-hover:text-accent">{link.name}</span>
                  <span className="min-w-0 truncate text-xs text-fg-dim" style={MONO}>
                    {link.handle}
                  </span>
                  <span aria-hidden className="ml-auto text-sm text-fg-dim group-hover:text-accent">
                    ↗
                  </span>
                </a>
              </li>
            ))}
            <li>
              <button type="button" onClick={handleEmailCopy} aria-live="polite" className={linkRow}>
                <span className="flex w-5 flex-shrink-0 justify-center text-fg-muted">
                  <Mail size={16} strokeWidth={1.5} />
                </span>
                <span className="min-w-0 truncate group-hover:text-accent">{EMAIL}</span>
                <span
                  className="ml-auto inline-flex flex-shrink-0 items-center gap-1.5 text-xs text-fg-dim group-hover:text-accent"
                  style={MONO}
                >
                  {emailCopied ? <Check size={14} strokeWidth={1.75} /> : <Copy size={14} strokeWidth={1.5} />}
                  {emailCopied ? t('aboutme.copied') : t('aboutme.copy')}
                </span>
              </button>
            </li>
          </ul>
        </Card>

      </div>
    </section>
  );
};

export default AboutMe;
