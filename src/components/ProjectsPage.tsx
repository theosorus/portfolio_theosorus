import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Briefcase, Code2, FolderGit2, GraduationCap, Trophy, type LucideIcon } from 'lucide-react';
import projectsData from '../data/projects.json';
import { Project } from '../type';
import GithubStars from './GithubStars';

const categories = ['All', 'Personal', 'School', 'AI', 'Simulations', 'Web', 'Software'];

const MAX_TAGS = 4;

const TYPE_ICONS: Record<string, LucideIcon> = {
  'Personal Project': FolderGit2,
  'School Project': GraduationCap,
  'Internship Project': Briefcase,
  Hackathon: Trophy,
};

const isGithubUrl = (url: string) => url.includes('github.com');
const isRealLink = (url: string | undefined): url is string => !!url && url !== 'none';

const Projects = () => {
  const [t] = useTranslation('global');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const allProjects = projectsData.projects as Project[];
  const currentProjects =
    selectedCategory === 'All'
      ? allProjects
      : allProjects.filter((p) => p.categories.includes(selectedCategory));

  return (
    <section
      id="projects"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 md:py-24"
    >
      <h2
        className="text-2xl md:text-3xl mb-8"
        style={{ fontFamily: 'var(--font-domine)' }}
      >
        {t('projects.title')}
      </h2>
      <div className="border-t border-white/[0.10]" />

      <div
        className="pt-6 pb-8 flex flex-wrap gap-2 text-xs"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            aria-pressed={selectedCategory === cat}
            className={`px-3 py-1.5 rounded-full border transition-colors ${
              selectedCategory === cat
                ? 'text-accent bg-accent/10 border-accent/40'
                : 'text-fg-dim bg-white/[0.02] border-white/[0.10] hover:text-fg-muted hover:border-white/[0.20]'
            }`}
          >
            {t(`projects.categories.${cat}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {currentProjects.map((project, index) => {
          const links = project.links ?? [];
          const primaryUrl = isRealLink(links[0]) ? links[0] : undefined;
          const githubUrl = links.find((l) => isRealLink(l) && isGithubUrl(l));
          const demoUrl = links.find((l) => isRealLink(l) && !isGithubUrl(l));
          const TypeIcon = TYPE_ICONS[project.type] ?? Code2;
          const title = t(`projects.${project.id}.title`);

          return (
            <article
              key={project.id || index}
              className="group relative isolate flex h-full flex-col rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.05] to-white/[0.015] p-2.5 transition-[border-color,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-white/[0.035] before:opacity-0 before:transition-opacity before:duration-500 before:ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-white/[0.18] hover:before:opacity-100 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-white/[0.06] bg-bg-elevated">
                <img
                  src={project.image}
                  alt={title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover opacity-90 transition-[opacity,scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02] group-hover:opacity-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>

              <div className="flex flex-1 flex-col gap-3 px-2.5 pb-2.5 pt-4">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-white/[0.10] bg-white/[0.04] text-accent"
                  >
                    <TypeIcon size={14} strokeWidth={1.75} />
                  </span>
                  <span
                    className="min-w-0 truncate text-[11px] uppercase tracking-wider text-fg-dim"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {t(`projects.types.${project.type}`, { defaultValue: project.type })} · {project.date}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-semibold leading-snug text-fg">
                  {primaryUrl ? (
                    <a
                      href={primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-accent/60"
                    >
                      {title}
                    </a>
                  ) : (
                    title
                  )}
                </h3>

                <p className="text-sm leading-relaxed text-fg-muted">
                  {t(`projects.${project.id}.description`)}
                </p>

                {project.tags.length > 0 && (
                  <ul
                    className="flex flex-wrap items-center gap-1.5 text-[11px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {project.tags.slice(0, MAX_TAGS).map((tag) => (
                      <li
                        key={tag.name}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.10] bg-white/[0.04] px-2.5 py-[3px] text-fg-muted"
                      >
                        {tag.image && (
                          <img
                            src={tag.image}
                            alt=""
                            loading="lazy"
                            className="h-3.5 w-3.5 rounded-sm object-contain"
                          />
                        )}
                        {tag.name}
                      </li>
                    ))}
                    {project.tags.length > MAX_TAGS && (
                      <li
                        className="px-1 text-fg-dim"
                        title={project.tags.slice(MAX_TAGS).map((tag) => tag.name).join(', ')}
                      >
                        +{project.tags.length - MAX_TAGS}
                      </li>
                    )}
                  </ul>
                )}

                {(githubUrl || demoUrl) && (
                  <div
                    className="relative z-10 mt-auto flex items-center gap-5 pt-1 text-xs"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {githubUrl && (
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent transition-colors hover:text-fg"
                      >
                        {t('projects.repository')} ↗
                      </a>
                    )}
                    {demoUrl && (
                      <a
                        href={demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent transition-colors hover:text-fg"
                      >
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
    </section>
  );
};

export default Projects;
