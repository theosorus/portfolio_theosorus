import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
] as const;

const NavBar = () => {
  const [t, i18n] = useTranslation('global');
  const [menuOpen, setMenuOpen] = useState(false);

  const currentLang = i18n.language?.startsWith('fr') ? 'fr' : 'en';

  const navLinks = [
    { href: '#about-me', label: t('navbar.aboutme') },
    { href: '#career', label: t('navbar.career') },
    { href: '#projects', label: t('navbar.projects') },
  ];

  return (
    <nav className="fixed top-0 left-0 w-full h-14 flex items-center justify-between px-4 sm:px-6 z-50 bg-bg/85 backdrop-blur-md border-b border-white/[0.08]">
      <a
        href="#home"
        className="text-sm sm:text-base md:text-lg text-fg hover:text-accent transition-colors truncate min-w-0"
        style={{ fontFamily: 'var(--font-domine)' }}
      >
        Théo Castillo
      </a>

      <div className="flex items-center gap-3 sm:gap-6 flex-shrink-0">
        <div className="hidden md:flex items-center gap-5">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-fg-muted hover:text-accent transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Segmented FR | EN switch: the highlighted thumb slides under the
            active language. Behaviour is unchanged, it only calls i18next. */}
        <div
          role="radiogroup"
          aria-label="Language"
          className="relative grid grid-cols-2 rounded-full border border-white/[0.10] bg-white/[0.04] p-0.5 text-[11px] font-medium"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          <span
            aria-hidden
            className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              currentLang === 'en' ? 'translate-x-full' : ''
            }`}
          />
          {LANGUAGES.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={currentLang === code}
              aria-label={label}
              onClick={() => i18n.changeLanguage(code)}
              className={`relative z-10 h-7 rounded-full px-3 uppercase transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/70 ${
                currentLang === code ? 'text-fg' : 'text-fg-dim hover:text-fg-muted'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        <button
          className="md:hidden text-fg-muted"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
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
        className={`absolute top-14 right-0 left-0 flex flex-col md:hidden transition-all duration-300 overflow-hidden bg-bg border-b border-white/[0.08] ${
          menuOpen ? 'max-h-80' : 'max-h-0'
        }`}
      >
        {navLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            className="px-6 py-3 text-sm text-fg-muted hover:text-accent transition-colors border-t border-white/[0.06]"
          >
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
};

export default NavBar;
