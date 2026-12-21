import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import projectsData from '../data/projects.json';
import { Project } from '../type';
import GithubStars from './GithubStars';
import { SectionHeading } from './ui/Design';
import { ArrowDown, ArrowUp, SlidersIcon, TerminalIcon } from './ui/Icons';

const categories = ['All', 'Personal', 'School', 'Hackathon', 'AI', 'Simulations', 'Web', 'Software'];

const MAX_TAGS = 4;

const isGithubUrl = (url: string) => url.includes('github.com');
const isRealLink = (url: string | undefined): url is string => !!url && url !== 'none';
const pad = (n: number) => String(n).padStart(2, '0');
/** Projects shown before "show more": three rows of 1, 2 or 3 cards (phones, md, lg). */
const FOLDED = { sm: 3, md: 6, lg: 9 };

const Projects = () => {
  const [t] = useTranslation('global');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const allProjects = projectsData.projects as Project[];
  // "Hackathon" goes by the project's type, so a new hackathon shows up
  // without being added to its categories too.
  const inCategory = (cat: string) => {
    if (cat === 'All') return allProjects;
    if (cat === 'Hackathon') return allProjects.filter((p) => p.type === 'Hackathon');
    return allProjects.filter((p) => p.categories.includes(cat));
  };
  const currentProjects = inCategory(selectedCategory);
  const n = currentProjects.length;
  // The button only where some cards are folded away at that width.
  const buttonClass = n <= FOLDED.md ? 'md:hidden' : n <= FOLDED.lg ? 'lg:hidden' : '';
  const more = (shown: number) => `+${Math.max(0, n - shown)}`;

  // Nothing moves on screen: unfolding adds the cards below the third row
  // where the button was; folding takes them away and the page follows the
  // button back up, so it stays under the pointer, with no scroll animation.
  // The browser's own scroll anchoring is off meanwhile, as it would pick some
  // other element to follow.
  const toggle = () => {
    const button = toggleRef.current;
    if (!button) return;
    const root = document.documentElement;
    const before = button.getBoundingClientRect().top;
    root.style.overflowAnchor = 'none';
    flushSync(() => setExpanded(!expanded));
    const shift = button.getBoundingClientRect().top - before;
    if (expanded && shift) window.scrollTo({ top: window.scrollY + shift, behavior: 'instant' });
    requestAnimationFrame(() => root.style.removeProperty('overflow-anchor'));
  };

  return (
    <section id="projects" className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 md:py-24">
      <SectionHeading title={t('projects.title')} count={allProjects.length} index="03" />

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <span className="mono flex-none text-xs uppercase text-fg-muted">
          <span className="mr-[1ch] text-accent">/</span>
          {t('projects.filter')}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className="chip"
            >
              {t(`projects.categories.${cat}`)}
              <span className="chip__count">{inCategory(cat).length}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        id="projects-grid"
        className={`grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3${expanded ? '' : ' projects-grid--folded'}`}
      >
        {currentProjects.map((project) => {
          const links = project.links ?? [];
          const primaryUrl = isRealLink(links[0]) ? links[0] : undefined;
          const githubUrl = links.find((l) => isRealLink(l) && isGithubUrl(l));
          const demoUrl = links.find((l) => isRealLink(l) && !isGithubUrl(l));
          const title = t(`projects.${project.id}.title`);
          // Numbered in the full list, so a project keeps its number whatever the filter.
          const number = pad(allProjects.indexOf(project) + 1);
          const type = t(`projects.types.${project.type}`, { defaultValue: project.type });

          return (
            <article
              key={project.id}
              className="project-card fig fig--soft group relative flex h-full flex-col"
            >
              <div className="fig__bar">
                <span className="fig__icon">
                  <TerminalIcon />
                </span>
                <span className="fig__caption">
                  [ {number} · {type} · {project.date} ]
                </span>
                <span className="fig__icon">
                  <SlidersIcon />
                </span>
              </div>

              <div className="fig__body aspect-[16/9]">
                <img
                  src={project.image}
                  alt={title}
                  loading="lazy"
                  decoding="async"
                  className="fig__img opacity-90 transition-[opacity,scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] group-hover:opacity-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>

              <div className="fig__foot flex flex-1 flex-col gap-3">
                <h3 className="project-title text-fg">
                  {primaryUrl ? (
                    <a
                      href={primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
                    >
                      <span className="project-title__text">{title}</span>
                    </a>
                  ) : (
                    <span className="project-title__text">{title}</span>
                  )}
                </h3>

                <p className="text-[15px] leading-[1.32] tracking-[-0.01em] text-fg-muted">
                  {t(`projects.${project.id}.description`)}
                </p>

                {project.tags.length > 0 && (
                  <ul className="tags">
                    {project.tags.slice(0, MAX_TAGS).map((tag) => (
                      <li key={tag.name} className="tag text-fg-muted">
                        {tag.name}
                      </li>
                    ))}
                    {project.tags.length > MAX_TAGS && (
                      <li
                        className="tag tag--more"
                        title={project.tags
                          .slice(MAX_TAGS)
                          .map((tag) => tag.name)
                          .join(', ')}
                      >
                        +{project.tags.length - MAX_TAGS}
                      </li>
                    )}
                  </ul>
                )}

                {(githubUrl || demoUrl) && (
                  <div className="relative z-10 mt-auto flex items-center gap-4 border-t border-white/[0.09] pt-3">
                    {githubUrl && (
                      <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                        {t('projects.repository')} ↗
                      </a>
                    )}
                    {demoUrl && (
                      <a href={demoUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                        {t('projects.demo')} ↗
                      </a>
                    )}
                    {githubUrl && <GithubStars githubUrl={githubUrl} className="ml-auto" />}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {n > FOLDED.sm && (
        <div className={`mt-8 flex items-center gap-4 ${buttonClass}`}>
          <span className="h-px flex-1 bg-white/[0.10]" aria-hidden />
          <button
            ref={toggleRef}
            type="button"
            className="cta"
            onClick={toggle}
            aria-expanded={expanded}
            aria-controls="projects-grid"
          >
            {t(expanded ? 'projects.show_less' : 'projects.show_more')}
            {!expanded && (
              <span className="cta__badge">
                <span className="md:hidden">{more(FOLDED.sm)}</span>
                <span className="max-md:hidden lg:hidden">{more(FOLDED.md)}</span>
                <span className="max-lg:hidden">{more(FOLDED.lg)}</span>
              </span>
            )}
            {expanded ? <ArrowUp className="icon-shift icon-shift--up" /> : <ArrowDown className="icon-shift icon-shift--down" />}
          </button>
          <span className="h-px flex-1 bg-white/[0.10]" aria-hidden />
        </div>
      )}
    </section>
  );
};

export default Projects;
