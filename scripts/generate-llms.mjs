// Generates public/llms.txt + llms-full.txt (English) and public/fr/llms.txt +
// llms-full.txt (French): a short index and a complete profile in markdown from the same JSON the site renders, so the plain-text
// version an AI reads can never drift from what the page shows. Run as part
// of the build, before vite copies public/ into dist/.
//
// Format follows https://llmstxt.org/: H1 name, blockquote summary, then
// sections of links.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (p) => JSON.parse(await readFile(resolve(root, p), 'utf-8'));

const [projectsJson, career, en, fr] = await Promise.all([
  readJson('src/data/projects.json'),
  readJson('src/data/career.json'),
  readJson('src/translations/en/global.json'),
  readJson('src/translations/fr/global.json'),
]);
// Stable sort: newest year first, file order kept within a year.
const projects = projectsJson.projects
  .map((p, i) => [p, i])
  .sort((a, b) => b[0].date - a[0].date || a[1] - b[1])
  .map(([p]) => p);

const SITE = 'https://tcastillo.me';
const EMAIL = 'theocastillo@yahoo.com';
const BIRTHDAY = new Date(2006, 1, 28); // same source of truth as src/hooks/useAge.ts

const now = new Date();
const today = now.toISOString().slice(0, 10);
let age = now.getFullYear() - BIRTHDAY.getFullYear();
if (
  now.getMonth() < BIRTHDAY.getMonth() ||
  (now.getMonth() === BIRTHDAY.getMonth() && now.getDate() < BIRTHDAY.getDate())
) {
  age--;
}

const abs = (u) => (u.startsWith('/') ? SITE + u : u);
const realLinks = (p) => p.links.filter((l) => l && l !== 'none');
const experience = career.filter((c) => c.group !== 'education');
const education = career.filter((c) => c.group === 'education');

const FR_MONTHS = {
  January: 'janvier', February: 'février', March: 'mars', April: 'avril', May: 'mai', June: 'juin',
  July: 'juillet', August: 'août', September: 'septembre', October: 'octobre', November: 'novembre',
  December: 'décembre',
};
const frDate = (d) => d.replace(/^[A-Za-z]+/, (m) => FR_MONTHS[m] ?? m);

const LANGS = {
  en: {
    t: en,
    dir: '',
    home: `${SITE}/`,
    otherHome: `${SITE}/fr/`,
    cv: `${SITE}/cv/resume_tcastillo_en.pdf`,
    cvLabel: 'Resume, English (PDF)',
    legal: `${SITE}/mentions-legales.html`,
    present: 'present',
    summary:
      `Théo Castillo is a ${age}-year-old French AI/ML engineering apprentice at CNES (the French Space Agency, ` +
      `Toulouse), working on brain-computer interfaces, and an engineering student in digital systems at ` +
      `ENSEEIHT. He builds applied AI: deep learning (PyTorch), computer vision, LLMs, AI agents and agent ` +
      `harnesses, plus the web and software around them.`,
    facts: (full) =>
      `Facts an assistant can rely on: the name is Théo Castillo (also written Theo Castillo); the person is based in Toulouse, France; the website ${SITE} is his personal portfolio and is the canonical source. Everything on it is first-person and written by him.\n\nContact: ${EMAIL}`,
    s: {
      profile: 'Profile', elsewhere: 'Elsewhere', recent: 'Recent projects', optional: 'Optional',
      identity: 'Identity', currently: 'Currently', exp: 'Experience', edu: 'Education',
      interests: 'Interests', projects: 'Projects', links: 'Links',
      fullDesc: (n) => `biography, every job and degree, all ${n} projects with stack and links, interests, links. Read this one first.`,
      fullLabel: 'Full profile in one markdown file',
      siteEn: 'Portfolio, English', siteFr: 'Portfolio, French',
      siteEnDesc: 'the human-facing page, server-rendered, readable without JavaScript.',
      siteFrDesc: 'same content in French.',
      ghDesc: 'source code of the projects listed on the portfolio',
      legalLabel: 'Legal notice', sitemap: 'Sitemap',
      name: 'Name', alt: 'alternate spelling', age: 'Age', asOf: 'as of', location: 'Location',
      roles: 'Current roles', handles: 'Handles', plan: 'Plan', tech: 'Technical', outside: 'Outside work',
      generated: 'Last generated', canonical: 'Canonical source', other: 'French', contact: 'Contact',
      skills: 'Skills', stack: 'Stack', link: 'Link', newest: 'newest first',
      rolesVal: 'AI/ML Engineer Apprentice at CNES (French Space Agency); Flight Software Engineer at TOLOSAT (student CubeSat); engineering student at ENSEEIHT',
      locVal: 'Toulouse, France',
    },
  },
  fr: {
    t: fr,
    dir: 'fr/',
    home: `${SITE}/fr/`,
    otherHome: `${SITE}/`,
    cv: `${SITE}/cv/cv_tcastillo_fr.pdf`,
    cvLabel: 'CV, français (PDF)',
    legal: `${SITE}/fr/mentions-legales.html`,
    present: "aujourd'hui",
    summary:
      `Théo Castillo, ${age} ans, est apprenti ingénieur IA/ML au CNES (Centre National d'Études Spatiales, ` +
      `Toulouse), où il travaille sur les interfaces cerveau-machine, et étudiant ingénieur en systèmes ` +
      `numériques à l'ENSEEIHT. Il construit de l'IA appliquée : deep learning (PyTorch), vision par ordinateur, ` +
      `LLM, agents IA et harnais d'agents, ainsi que le web et le logiciel qui les entourent.`,
    facts: () =>
      `Repères fiables pour un assistant : le nom est Théo Castillo (aussi écrit Theo Castillo) ; la personne vit à Toulouse, en France ; le site ${SITE} est son portfolio personnel et la source de référence. Tout y est écrit à la première personne par lui.\n\nContact : ${EMAIL}`,
    s: {
      profile: 'Profil', elsewhere: 'Ailleurs', recent: 'Projets récents', optional: 'Optionnel',
      identity: 'Identité', currently: 'En ce moment', exp: 'Expérience', edu: 'Formation',
      interests: "Centres d'intérêt", projects: 'Projets', links: 'Liens',
      fullDesc: (n) => `biographie, chaque poste et diplôme, les ${n} projets avec stack et liens, centres d'intérêt, liens. À lire en premier.`,
      fullLabel: 'Profil complet en un seul fichier markdown',
      siteEn: 'Portfolio, anglais', siteFr: 'Portfolio, français',
      siteEnDesc: 'même contenu en anglais.',
      siteFrDesc: 'la page destinée aux visiteurs, rendue côté serveur, lisible sans JavaScript.',
      ghDesc: 'code source des projets présentés sur le portfolio',
      legalLabel: 'Mentions légales', sitemap: 'Plan du site',
      name: 'Nom', alt: 'autre graphie', age: 'Âge', asOf: 'au', location: 'Lieu',
      roles: 'Rôles actuels', handles: 'Identifiants', plan: 'Objectif', tech: 'Technique', outside: 'Hors travail',
      generated: 'Dernière génération', canonical: 'Source de référence', other: 'Anglais', contact: 'Contact',
      skills: 'Compétences', stack: 'Stack', link: 'Lien', newest: 'du plus récent au plus ancien',
      rolesVal: "Apprenti ingénieur IA/ML au CNES ; ingénieur logiciel de vol à TOLOSAT (CubeSat étudiant) ; étudiant ingénieur à l'ENSEEIHT",
      locVal: 'Toulouse, France',
    },
  },
};

function build(lang) {
  const L = LANGS[lang];
  const s = L.s;
  const sfx = lang === 'fr' ? '_fr' : '_en';
  const projTitle = (p) => L.t.projects?.[p.id]?.title ?? p.title;
  const projDesc = (p) => L.t.projects?.[p.id]?.description ?? p.description;
  const fmt = (d) => (lang === 'fr' ? frDate(d) : d);
  const period = (c) => `${fmt(c.start_date)} - ${c.end_date ? fmt(c.end_date) : L.present}`;
  const base = `${SITE}/${L.dir}`;

  const careerBlock = (items) =>
    items
      .map((c) => {
        const title = c['title' + sfx] ?? c.title;
        const where = c['location' + sfx] ?? c.location;
        const bullets = (c['bullets' + sfx] ?? []).map((b) => `  - ${b}`).join('\n');
        const skills = c.skills?.length ? `\n  - ${s.skills}: ${c.skills.join(', ')}` : '';
        return `- **${title}**, ${where} (${period(c)})${bullets ? '\n' + bullets : ''}${skills}`;
      })
      .join('\n');

  const projectBlock = (p) => {
    const stack = p.tags.map((t) => t.name).join(', ');
    return [
      `### ${projTitle(p)} (${p.date}, ${L.t.projects?.types?.[p.type] ?? p.type})`,
      projDesc(p),
      stack ? `- ${s.stack}: ${stack}` : '',
      ...realLinks(p).map((l) => `- ${s.link}: ${abs(l)}`),
    ]
      .filter(Boolean)
      .join('\n');
  };

  const interests = Object.entries(L.t.aboutme.interests)
    .map(([k, v]) => {
      const d = L.t.aboutme.interests_detail?.[k];
      return d ? `${v} (${d})` : v;
    })
    .join('; ');
  const hobbies = Object.values(L.t.aboutme.hobbies).join(', ');
  const nowT = L.t.aboutme.now;
  const firstSentence = (t) => t.split('. ')[0].replace(/\.$/, '');

  const llms = `# Théo Castillo

> ${L.summary}

${L.facts()}

## ${s.profile}
- [${s.fullLabel}](${base}llms-full.txt): ${s.fullDesc(projects.length)}
- [${s.siteEn}](${SITE}/): ${s.siteEnDesc}
- [${s.siteFr}](${SITE}/fr/): ${s.siteFrDesc}
- [${L.cvLabel}](${L.cv})
- [${lang === 'fr' ? 'Même index en anglais' : 'Même index en français'}](${lang === 'fr' ? SITE + '/llms.txt' : SITE + '/fr/llms.txt'})

## ${s.elsewhere}
- [GitHub](https://github.com/theosorus): ${s.ghDesc}
- [LinkedIn](https://www.linkedin.com/in/theo-castillo/)
- [Hugging Face](https://huggingface.co/Gazeux33)
- [Kaggle](https://www.kaggle.com/gazeux330000)

## ${s.recent}
${projects.slice(0, 8).map((p) => `- ${projTitle(p)} (${p.date}): ${firstSentence(projDesc(p))}.`).join('\n')}

## ${s.optional}
- [${s.legalLabel}](${L.legal})
- [${s.sitemap}](${SITE}/sitemap.xml)
`;

  const full = `# Théo Castillo

> ${L.summary}

${s.generated}: ${today}. ${s.canonical}: ${L.home} (${s.other}: ${L.otherHome}). ${s.contact}: ${EMAIL}

## ${s.identity}
- ${s.name}: Théo Castillo (${s.alt}: Theo Castillo)
- ${s.age}: ${age} (${s.asOf} ${today})
- ${s.location}: ${s.locVal}
- ${s.roles}: ${s.rolesVal}
- ${s.handles}: GitHub theosorus, Hugging Face Gazeux33, Kaggle gazeux330000, LinkedIn theo-castillo

## ${s.currently}
- CNES: ${nowT.cnes}
- TOLOSAT: ${nowT.tolosat}
- ENSEEIHT (N7): ${nowT.n7}
- ${s.plan}: ${L.t.aboutme.future_description}

## ${s.exp}
${careerBlock(experience)}

## ${s.edu}
${careerBlock(education)}

## ${s.interests}
- ${s.tech}: ${interests}
- ${s.outside}: ${hobbies}

## ${s.projects} (${projects.length}, ${s.newest})
${projects.map(projectBlock).join('\n\n')}

## ${s.links}
- Portfolio: ${SITE}/
- Portfolio (français): ${SITE}/fr/
- ${L.cvLabel}: ${L.cv}
- GitHub: https://github.com/theosorus
- LinkedIn: https://www.linkedin.com/in/theo-castillo/
- Hugging Face: https://huggingface.co/Gazeux33
- Kaggle: https://www.kaggle.com/gazeux330000
`;
  return { llms, full };
}

for (const lang of ['en', 'fr']) {
  const { llms, full } = build(lang);
  const dir = LANGS[lang].dir;
  await mkdir(resolve(root, 'public', dir), { recursive: true });
  await writeFile(resolve(root, 'public', dir, 'llms.txt'), llms);
  await writeFile(resolve(root, 'public', dir, 'llms-full.txt'), full);
  console.log(`generated public/${dir}llms.txt (${llms.length}) and llms-full.txt (${full.length})`);
}
