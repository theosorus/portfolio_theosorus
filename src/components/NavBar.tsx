import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCV } from '../hooks/useCV';
import { ArrowUpRight } from './ui/Icons';

const LANGUAGES = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
] as const;

interface NavBarProps {
  shellOpen: boolean;
  onToggleShell: () => void;
}

const NavBar = ({ shellOpen, onToggleShell }: NavBarProps) => {
  const [t, i18n] = useTranslation('global');
  const [menuOpen, setMenuOpen] = useState(false);
  const { view: viewCV } = useCV();

  const currentLang = i18n.language?.startsWith('fr') ? 'fr' : 'en';

  // Numbered like the section titles they lead to.
  const navLinks = [
    { href: '#about-me', label: t('navbar.aboutme') },
    { href: '#career', label: t('navbar.career') },
    { href: '#projects', label: t('navbar.projects') },
  ];

  return (
    <nav className="fixed top-0 left-0 z-50 flex h-14 w-full items-center justify-between border-b border-white/[0.10] bg-bg/80 px-4 backdrop-blur-md sm:px-6">
      <a href="#home" className="flex min-w-0 items-center gap-2.5 text-fg transition-colors hover:text-accent">
        <span className="logo-mark flex-none" aria-hidden />
        <span className="truncate text-base sm:text-lg" style={{ fontFamily: 'var(--font-domine)' }}>
          Théo Castillo
        </span>
      </a>

      <div className="flex flex-shrink-0 items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link, i) => (
            <a key={link.href} href={link.href} className="nav-link">
              <span className="nav-link__n">0{i + 1}</span>
              {link.label}
            </a>
          ))}
          <button
            type="button"
            className="nav-link nav-shell"
            onClick={onToggleShell}
            aria-expanded={shellOpen}
            aria-controls="shell"
          >
            <span className="nav-shell__key">[S]</span>
            {t('navbar.shell')}
          </button>
        </div>

        {/* The CV, at hand from anywhere on the page. */}
        <button type="button" className="nav-cv" onClick={viewCV}>
          {t('navbar.cv')}
          <ArrowUpRight />
        </button>

        {/* FR | EN switch; it only calls i18next. */}
        <div role="radiogroup" aria-label="Language" className="lang-switch">
          {LANGUAGES.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={currentLang === code}
              aria-label={label}
              onClick={() => i18n.changeLanguage(code)}
            >
              {code}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center text-fg-muted md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
          aria-expanded={menuOpen}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            {menuOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>
      </div>

      <div
        className={`absolute top-14 right-0 left-0 flex flex-col overflow-hidden border-b border-white/[0.10] bg-bg transition-all duration-300 md:hidden ${
          menuOpen ? 'max-h-80' : 'max-h-0'
        }`}
      >
        {navLinks.map((link, i) => (
          <a
            key={link.href}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            className="mono flex items-center gap-3 border-t border-white/[0.08] px-6 py-3.5 text-[13px] uppercase text-fg-muted transition-colors hover:text-accent"
          >
            <span className="text-accent">0{i + 1}</span>
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
};

export default NavBar;
