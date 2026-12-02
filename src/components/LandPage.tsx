import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { useCV } from '../hooks/useCV';

// Straightened (rocket axis vertical and centred) and cropped to 2:3 from
// the original iPhone shot, then exported at two widths in AVIF and WebP; the
// frame below never renders wider than 380px, so 960w covers it at 2x DPR.
// Regenerate both formats together if the crop changes.
const HERO_SIZES = '(min-width: 1024px) 380px, (min-width: 640px) 340px, 300px';
const heroSrcSet = (ext: 'avif' | 'webp') =>
  `/hero/theo-ariane5-480.${ext} 480w, /hero/theo-ariane5-960.${ext} 960w`;

const LandPage = () => {
  const [t] = useTranslation('global');
  const hasAnimated = useRef(false);
  const { view } = useCV();

  useEffect(() => {
    if (hasAnimated.current) return;
    hasAnimated.current = true;
    gsap.fromTo(
      '.hero-block',
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.55, stagger: 0.08, ease: 'power2.out' },
    );
  }, []);

  return (
    <section
      id="home"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-10 md:min-h-[88vh] flex items-center"
    >
      {/* Text and photo form one centred group with a fixed gap, so they stay
          together however wide the page gets instead of drifting to the edges. */}
      <div className="flex w-full flex-col gap-12 md:flex-row md:items-center md:justify-center md:gap-12 lg:gap-16">
        <div className="flex min-w-0 flex-col items-start gap-6 sm:gap-7 md:max-w-2xl md:flex-1">
          <div className="hero-block flex flex-col gap-3 w-full">
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl leading-tight break-words"
              style={{ fontFamily: 'var(--font-domine)' }}
            >
              {t('landpage.name_full')}
            </h1>
            <p
              className="text-xs sm:text-sm lg:text-base text-fg-muted flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-x-3 gap-y-1"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              <span>{t('landpage.role_part1')}</span>
              <span aria-hidden className="hidden lg:inline text-fg-dim">|</span>
              <span>{t('landpage.role_part2')}</span>
            </p>
            <div className="h-px w-12 sm:w-16 bg-accent/60 mt-1" />
          </div>

          <p className="hero-block text-sm sm:text-base lg:text-lg text-fg-muted leading-relaxed max-w-2xl">
            {t('landpage.bio_intro')}
            <span className="text-fg font-medium">{t('landpage.bio_ai')}</span>
            {t('landpage.bio_bridge')}
            <span className="text-fg font-medium">{t('landpage.bio_research')}</span>
            {t('landpage.bio_and')}
            <span className="text-fg font-medium">{t('landpage.bio_production')}</span>
            {t('landpage.bio_end')}
          </p>

          <div
            className="hero-block flex flex-wrap gap-x-5 sm:gap-x-6 gap-y-3 mt-2 text-xs sm:text-sm"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            <a
              href="#projects"
              className="text-fg-muted hover:text-accent transition-colors"
            >
              → {t('landpage.cta_projects')}
            </a>
            <button
              type="button"
              onClick={view}
              className="text-fg-muted hover:text-accent transition-colors"
            >
              ↓ {t('landpage.cta_cv')}
            </button>
            <a
              href="#about-me"
              className="text-fg-muted hover:text-accent transition-colors"
            >
              ✉ {t('landpage.cta_contact')}
            </a>
          </div>
        </div>

        <div className="hero-block mx-auto w-full max-w-[300px] flex-shrink-0 sm:max-w-[340px] md:mx-0 md:w-[300px] lg:w-[340px] lg:max-w-none xl:w-[380px]">
          <picture>
            <source type="image/avif" srcSet={heroSrcSet('avif')} sizes={HERO_SIZES} />
            <img
              src="/hero/theo-ariane5-480.webp"
              srcSet={heroSrcSet('webp')}
              sizes={HERO_SIZES}
              width={960}
              height={1440}
              alt={t('landpage.photo_alt')}
              fetchPriority="high"
              decoding="async"
              className="block aspect-[2/3] h-auto w-full rounded-lg border border-white/[0.08] bg-bg-elevated object-cover"
            />
          </picture>
        </div>
      </div>
    </section>
  );
};

export default LandPage;
