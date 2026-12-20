import { useTranslation } from 'react-i18next';
import { Rule } from './ui/Design';

/** Registration marks along the footer's top line, every eighth of the width. */
const GRID = [0, 12.5, 25, 37.5, 50, 62.5, 75, 87.5, 100];

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [t] = useTranslation('global');
  const legalNoticeHref =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/fr/')
      ? '/fr/mentions-legales.html'
      : '/mentions-legales.html';

  const shuffle = <T,>(array: T[]): T[] => {
    const out = [...array];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  const portfolios = [
    { key: 'clement', url: 'https://clembarr.dev' },
    ...shuffle([
      { key: 'zao', url: 'https://zaofromage.github.io/portfolio/' },
      { key: 'alexandre', url: 'https://carcroks.github.io/' },
      { key: 'rodolphe', url: 'https://rodolphe.sh/' },
      { key: 'antoine', url: 'https://labian0.github.io/' },
      { key: 'elias', url: 'https://eliasgauthier.fr' },
      { key: 'mathieu', url: 'https://matjay.me/' },
    ]),
  ];

  const link = 'px-0.5 -mx-0.5 text-fg-muted transition-colors hover:bg-accent hover:text-bg';

  return (
    <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 pb-10 sm:pb-12 mt-8 sm:mt-12">
      <Rule at={GRID} />
      <div className="mono flex flex-col gap-6 pt-8 text-xs uppercase">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-fg-muted">
            <span className="logo-mark flex-none" aria-hidden />
            <span>© {currentYear} Théo Castillo</span>
            <span className="text-fg-dim">·</span>
            <a href={legalNoticeHref} className={link}>
              {t('footer.legal_notice_link')}
            </a>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <a href="mailto:theocastillo@yahoo.com" className={link}>
              email
            </a>
            <a href="https://github.com/theosorus" target="_blank" rel="noopener noreferrer" className={link}>
              github
            </a>
            <a href="https://www.linkedin.com/in/theo-castillo/" target="_blank" rel="noopener noreferrer" className={link}>
              linkedin
            </a>
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className={`${link} uppercase`}>
              ↑ {t('footer.back_to_top')}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
          <span className="flex-none text-fg-muted">
            <span className="mr-[1ch] text-accent">/</span>
            {t('footer.see_also')}
          </span>
          <ul className="tags">
            {portfolios.map(({ key, url }) => (
              <li key={key}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="tag text-fg-muted">
                  {t(`footer.portfolios.${key}`)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
