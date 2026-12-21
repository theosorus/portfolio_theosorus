import { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, Github, Linkedin, Mail } from 'lucide-react';
import projectsData from '../data/projects.json';
import careerData from '../data/career.json';
import { useCV } from '../hooks/useCV';
import { useAge } from '../hooks/useAge';
import { Fig, Label, SectionHeading } from './ui/Design';
import { ArrowUpRight, DownloadIcon } from './ui/Icons';
import Hobbies from './about/Hobbies';
import Interests from './about/Interests';
import Travel from './about/Travel';

const EMAIL = 'theocastillo@yahoo.com';

const LINKS = [
  { name: 'GitHub', handle: 'theosorus', href: 'https://github.com/theosorus', icon: <Github size={15} strokeWidth={1.5} /> },
  {
    name: 'LinkedIn',
    handle: 'theo-castillo',
    href: 'https://www.linkedin.com/in/theo-castillo/',
    icon: <Linkedin size={15} strokeWidth={1.5} />,
  },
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

const Panel = ({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) => (
  <article id={id} className={`panel p-5 sm:p-6 ${className}`}>
    {children}
  </article>
);

const AboutMe = () => {
  const [t] = useTranslation('global');
  const { download, view, thumb } = useCV();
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

  return (
    <section id="about-me" className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 md:py-24">
      <SectionHeading title={t('aboutme.section_title')} index="01" />

      {/* Same bento grid as before: who / now / next on top, then the
          interests with their drawing across the full width, then travel
          beside the hobbies and the links. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
        {/* Who: photo, intro, live age, figures, CV */}
        <Panel className="flex flex-col gap-6 sm:flex-row md:col-span-2 lg:col-span-6">
          <Fig caption="FIG. 2" ratio="4 / 5" className="w-full self-start sm:w-[42%] sm:flex-shrink-0">
            <img src="/island.webp" alt="Théo Castillo" width={900} height={808} loading="lazy" className="fig__img" />
          </Fig>
          <div className="flex min-w-0 flex-1 flex-col">
            <Label>{t('aboutme.who_title')}</Label>
            <p className="statement pt-4">
              {t('aboutme.description_before_age')}{' '}
              <span className="mark">
                {age} {t('aboutme.years_old')}
              </span>
              , {t('aboutme.description_after_age')}
            </p>
            <p className="typeline mt-5 text-fg-muted">
              <span className="square" aria-hidden />
              <span>
                {age + 1} {t('aboutme.years_old')} {t('aboutme.countdown_in')} {countdown.days}
                {t('aboutme.countdown_days')} {pad(countdown.hours)}H{pad(countdown.minutes)}M{pad(countdown.seconds)}S
              </span>
              <span className="cursor-block text-accent" aria-hidden />
            </p>

            <dl className="mt-5 grid grid-cols-3 gap-3">
              {STATS.map((stat) => (
                <div key={stat.key} className="flex flex-col-reverse gap-1.5 border-l border-white/[0.12] pl-3">
                  <dt className="mono text-[11px] uppercase text-fg-dim">{t(`aboutme.stats.${stat.key}`)}</dt>
                  <dd className="text-[30px] leading-none text-fg tabular-nums" style={{ fontFamily: 'var(--font-domine)' }}>
                    {pad(stat.value)}
                  </dd>
                </div>
              ))}
            </dl>

            {/* The CV, with its page in miniature: a click on the page opens it. */}
            <div className="mt-6 flex items-center gap-3.5 sm:mt-auto sm:pt-6">
              <button type="button" className="cv-page" onClick={view} aria-label={t('aboutme.cv.view')}>
                <img src={thumb} alt="" width={260} height={368} loading="lazy" decoding="async" />
              </button>
              <div className="min-w-0">
                <p className="mono text-[11px] uppercase text-fg-dim">{t('aboutme.cv.meta')}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="cta cta--sm cta--primary" onClick={download}>
                    <DownloadIcon />
                    {t('aboutme.download_cv')}
                  </button>
                  <button type="button" className="cta cta--sm cta--quiet" onClick={view}>
                    {t('aboutme.view_cv')}
                    <ArrowUpRight />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Panel>

        {/* Now */}
        <Panel className="lg:col-span-3">
          <Label>{t('aboutme.working_on_title')}</Label>
          <ul className="link-rows">
            {NOW.map((item) => (
              <li key={item.key} className="flex items-start gap-3 py-4">
                <img
                  src={item.logo}
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  className="h-8 w-8 flex-shrink-0 rounded-[2px] bg-white object-contain p-0.5"
                />
                <div className="min-w-0">
                  <p className="mono text-[13px] uppercase leading-5 text-fg">{item.org}</p>
                  <p className="mt-0.5 text-[14.5px] leading-5 tracking-[-0.01em] text-fg-muted">
                    {t(`aboutme.now.${item.key}`)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        {/* Next */}
        <Panel className="lg:col-span-3">
          <Label>{t('aboutme.future_title')}</Label>
          <p className="statement pt-4">{t('aboutme.future_description')}</p>
        </Panel>

        {/* Interests, each with its animated drawing */}
        <Panel className="md:col-span-2 lg:col-span-12">
          <Interests />
        </Panel>

        {/* Travel globe */}
        <Panel className="md:col-span-2 lg:col-span-7">
          <Travel />
        </Panel>

        {/* Hobbies and links, stacked beside the globe */}
        <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-2 lg:col-span-5 lg:flex lg:flex-col lg:gap-5">
          <Panel>
            <Hobbies />
          </Panel>

          <Panel id="contact" className="lg:flex-1">
            <Label>{t('aboutme.all_links')}</Label>
            <ul className="link-rows pt-1">
              {LINKS.map((link) => (
                <li key={link.name}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="link-row">
                    <span className="link-row__logo" aria-hidden>
                      {link.icon}
                    </span>
                    <span className="link-row__name">{link.name}</span>
                    <span className="link-row__detail truncate">{link.handle}</span>
                    <ArrowUpRight className="h-2.5 w-2.5 flex-none text-fg-muted" />
                  </a>
                </li>
              ))}
              <li>
                <button type="button" onClick={handleEmailCopy} aria-live="polite" className="link-row">
                  <span className="link-row__logo" aria-hidden>
                    <Mail size={15} strokeWidth={1.5} />
                  </span>
                  <span className="link-row__name min-w-0 truncate normal-case">{EMAIL}</span>
                  <span className="ml-auto inline-flex flex-none items-center gap-1.5 text-[12px] text-fg-muted">
                    {emailCopied ? <Check size={13} strokeWidth={1.75} /> : <Copy size={13} strokeWidth={1.5} />}
                    {emailCopied ? t('aboutme.copied') : t('aboutme.copy')}
                  </span>
                </button>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </section>
  );
};

export default AboutMe;
