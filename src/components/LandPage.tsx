import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { useCV } from '../hooks/useCV';
import { useScramble } from '../hooks/useScramble';
import { Crosses, Fig } from './ui/Design';
import { ArrowDown, ArrowRight, ArrowUpRight } from './ui/Icons';

// Straightened (rocket axis vertical and centred) and cropped to 2:3 from
// the original iPhone shot, then exported at two widths in AVIF and WebP; the
// frame below never renders wider than 380px, so 960w covers it at 2x DPR.
// Regenerate both formats together if the crop changes.
const HERO_SIZES = '(min-width: 1024px) 380px, (min-width: 640px) 340px, 300px';
const heroSrcSet = (ext: 'avif' | 'webp') =>
  `/hero/theo-ariane5-480.${ext} 480w, /hero/theo-ariane5-960.${ext} 960w`;

/** Where the registration marks sit along the top and bottom of the hero, in %. */
const MARKS = [0, 62, 87, 100];

const LandPage = () => {
  const [t] = useTranslation('global');
  const hasAnimated = useRef(false);
  const { view } = useCV();
  const name = t('landpage.name_full');
  const live = useScramble(name, 1100);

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
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4 sm:pt-12 md:min-h-[88vh] flex flex-col justify-center"
    >
      <Crosses at={MARKS} />
      {/* Text and photo form one centred group with a fixed gap, so they stay
          together however wide the page gets instead of drifting to the edges. */}
      <div className="flex w-full flex-col gap-12 py-12 sm:py-16 md:flex-row md:items-center md:justify-center md:gap-12 lg:gap-16">
        <div className="flex min-w-0 flex-col items-start gap-7 sm:gap-8 md:max-w-2xl md:flex-1">
          <div className="hero-block flex w-full flex-col gap-5">
            <p className="mono flex items-center gap-2.5 text-xs uppercase text-fg-muted">
              <span className="square" aria-hidden />
              {t('landpage.hello')}
            </p>
            <h1 className="hero-title">
              <span className="sr-only">{name}</span>
              <span className="scramble" aria-hidden>
                <span className="scramble__ghost">{name}</span>
                <span className="scramble__live">{live}</span>
              </span>
              <span className="hero-cursor" aria-hidden />
            </h1>
            <p className="mono flex flex-col gap-x-3 gap-y-1 text-xs text-fg-muted sm:text-sm lg:flex-row lg:flex-wrap lg:items-center lg:text-base">
              <span>{t('landpage.role_part1')}</span>
              <span aria-hidden className="hidden text-fg-dim lg:inline">
                |
              </span>
              <span>{t('landpage.role_part2')}</span>
            </p>
          </div>

          <p className="hero-block lede max-w-2xl">
            {t('landpage.bio_intro')}
            <strong>{t('landpage.bio_ai')}</strong>
            {t('landpage.bio_bridge')}
            <strong>{t('landpage.bio_research')}</strong>
            {t('landpage.bio_and')}
            <strong>{t('landpage.bio_production')}</strong>
            {t('landpage.bio_end')}
          </p>

          <div className="hero-block flex w-full flex-wrap gap-2.5">
            <a href="#projects" className="cta cta--primary max-sm:flex-1 max-sm:justify-center">
              {t('landpage.cta_projects')}
              <ArrowRight className="icon-shift icon-shift--right" />
            </a>
            <button type="button" onClick={view} className="cta max-sm:flex-1 max-sm:justify-center">
              {t('landpage.cta_cv')}
              <span className="cta__badge">PDF</span>
              <ArrowUpRight />
            </button>
            <a href="#contact" className="cta max-sm:w-full max-sm:justify-center">
              {t('landpage.cta_contact')}
              <ArrowDown className="icon-shift icon-shift--down" />
            </a>
          </div>
        </div>

        <div className="hero-block mx-auto w-full max-w-[300px] flex-shrink-0 sm:max-w-[340px] md:mx-0 md:w-[300px] lg:w-[340px] lg:max-w-none xl:w-[380px]">
          <Fig caption="FIG. 1 · ARIANE 5" ratio="2 / 3">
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
                className="fig__img"
              />
            </picture>
          </Fig>
        </div>
      </div>
      <Crosses at={MARKS} />
    </section>
  );
};

export default LandPage;
