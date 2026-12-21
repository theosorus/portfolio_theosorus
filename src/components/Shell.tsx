// From portfolio_v2, without the theme command (one theme here).
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import Window from './Window';
import banner from './banner.txt?raw';
import { CAREER, EMAIL, EXPERIENCE, PROJECTS, SOCIALS, localized, orgOf, parseLooseDate, primaryUrl } from '../lib/data';
import { copyText } from '../lib/copy';
import { scrollToCenter, scrollToId } from '../lib/scroll';
import { openTab } from '../lib/openTab';
import { useAge } from '../hooks/useAge';
import { useCV } from '../hooks/useCV';
import { useGithub } from '../hooks/useGithub';

type Line = { kind: 'in' | 'out' | 'err'; text: string };

const COMMANDS = [
  'help', 'whoami', 'ls', 'cd', 'projects', 'open', 'career', 'stats',
  'cv', 'email', 'socials', 'lang', 'clear', 'exit', 'echo', 'date',
];

const SECTIONS: Record<string, string> = {
  projects: 'projects', projets: 'projects',
  career: 'career', parcours: 'career',
  about: 'about-me', profil: 'about-me', apropos: 'about-me', 'a-propos': 'about-me',
  contact: 'contact',
  top: 'top', home: 'top', '~': 'top', '..': 'top', '/': 'top',
};

const year = (value: string) => parseLooseDate(value)?.getFullYear() ?? '';

const Shell = ({ onClose }: { onClose: () => void }) => {
  const { t, i18n } = useTranslation('global');
  const { age } = useAge();
  const { view } = useCV();
  const gh = useGithub();
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = bodyRef.current?.parentElement;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const out = (...text: string[]): Line[] => text.map((s) => ({ kind: 'out', text: s }));
  const err = (text: string): Line[] => [{ kind: 'err', text }];

  const run = (raw: string): Line[] | 'clear' => {
    const [cmd = '', ...args] = raw.trim().split(/\s+/);
    const arg = args.join(' ');
    switch (cmd.toLowerCase()) {
      case '':
        return [];
      case 'help':
        return out(...(t('shell.help', { returnObjects: true }) as string[]));
      case 'whoami':
        return out(t('shell.whoami', { age }));
      case 'ls':
        return out('projects/   career/   about/   contact/');
      case 'cd': {
        const id = SECTIONS[arg.toLowerCase()];
        if (!id) return err(t('shell.cd_ko', { section: arg || '?' }));
        if (id === 'contact') scrollToCenter(id);
        else scrollToId(id);
        return out(t('shell.cd_ok', { section: id }));
      }
      case 'projects': {
        const q = arg.toLowerCase();
        const list = PROJECTS.filter(
          (p) =>
            !q ||
            p.id.toLowerCase().includes(q) ||
            t(`projects.${p.id}.title`).toLowerCase().includes(q) ||
            p.tags.some((tag) => tag.name.toLowerCase().includes(q)),
        );
        return out(
          ...list.map((p) => `${p.id.padEnd(30)} ${p.date}  ${t(`shell.types_short.${p.type}`, { defaultValue: p.type })}`),
          t('shell.count', { n: list.length }),
        );
      }
      case 'open': {
        const p = PROJECTS.find((x) => x.id.toLowerCase() === arg.toLowerCase());
        if (!p) return err(t('shell.open_ko', { id: arg || '?' }));
        const url = primaryUrl(p);
        if (!url) return err(t('shell.open_none', { id: p.id }));
        openTab(url);
        return out(t('shell.open_ok', { url }));
      }
      case 'career': {
        const lang = i18n.language?.startsWith('fr') ? 'fr' : 'en';
        return out(
          ...CAREER.map((c) => {
            const span = `${year(c.start_date)}-${c.end_date.trim() ? year(c.end_date) : 'now'}`;
            return `${span.padEnd(10)} ${localized(c, 'title', lang)} @ ${orgOf(localized(c, 'location', lang))}`;
          }),
        );
      }
      case 'stats':
        return out(
          `${t('shell.stats.projects').padEnd(22)} ${PROJECTS.length}`,
          `${t('shell.stats.hackathons').padEnd(22)} ${PROJECTS.filter((p) => p.type === 'Hackathon').length}`,
          `${t('shell.stats.experiences').padEnd(22)} ${EXPERIENCE.length}`,
          `${t('shell.stats.age').padEnd(22)} ${age}`,
          ...(gh
            ? [`${t('shell.stats.stars').padEnd(22)} ${gh.totalStars}`, `${t('shell.stats.repos').padEnd(22)} ${gh.publicRepos}`]
            : []),
        );
      case 'cv':
      case 'resume':
        view();
        return out(t('shell.cv_ok'));
      case 'email':
      case 'contact':
        copyText(EMAIL);
        return out(t('shell.email_ok', { email: EMAIL }));
      case 'socials':
        return out(...SOCIALS.map((s) => `${s.name.padEnd(14)} ${s.href}`));
      case 'lang': {
        const l = arg.toLowerCase();
        if (l !== 'fr' && l !== 'en') return err('lang <fr|en>');
        i18n.changeLanguage(l);
        return out(t('shell.lang_ok', { lang: l, lng: l }));
      }
      case 'echo':
        return out(arg);
      case 'date':
        return out(new Date().toString());
      case 'clear':
        return 'clear';
      case 'exit':
        onClose();
        return [];
      case 'sudo':
      case 'rm':
        return err(t('shell.sudo'));
      default:
        return err(t('shell.unknown', { cmd }));
    }
  };

  const submit = () => {
    const result = run(input);
    if (input.trim()) setHistory((h) => [input, ...h].slice(0, 50));
    setCursor(-1);
    setInput('');
    if (result === 'clear') setLines([]);
    else setLines((l) => [...l, { kind: 'in', text: input }, ...result]);
  };

  const complete = () => {
    const parts = input.split(/\s+/);
    if (parts.length === 1) {
      const hits = COMMANDS.filter((c) => c.startsWith(parts[0].toLowerCase()));
      if (hits.length === 1) setInput(`${hits[0]} `);
      else if (hits.length > 1) setLines((l) => [...l, ...out(hits.join('   '))]);
      return;
    }
    const pools: Record<string, string[]> = {
      open: PROJECTS.map((p) => p.id),
      cd: Object.keys(SECTIONS),
      lang: ['fr', 'en'],
    };
    const pool = pools[parts[0]] ?? [];
    const hits = pool.filter((x) => x.toLowerCase().startsWith(parts[1].toLowerCase()));
    if (hits.length === 1) setInput(`${parts[0]} ${hits[0]}`);
    else if (hits.length > 1) setLines((l) => [...l, ...out(hits.join('   '))]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit();
    else if (e.key === 'Tab') {
      e.preventDefault();
      complete();
    } else if (e.key === 'ArrowUp' && history.length) {
      e.preventDefault();
      const next = Math.min(cursor + 1, history.length - 1);
      setCursor(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = cursor - 1;
      setCursor(next);
      setInput(next >= 0 ? history[next] : '');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <Window id="shell" title={t('shell.title')} variant="shell" closeLabel={t('shell.close')} onClose={onClose} draggable>
      <div
        ref={bodyRef}
        className="terminal"
        style={{ minHeight: '100%' }}
        onClick={() => {
          if (!window.getSelection()?.toString()) inputRef.current?.focus();
        }}
      >
        <pre className="terminal__banner">{banner.replace(/\n+$/, '')}</pre>
        <hr className="terminal__rule" />
        <pre>{t('shell.hint')}</pre>
        <hr className="terminal__rule" />
        {lines.map((l, i) => (
          <pre key={i} className={l.kind === 'err' ? 'terminal__err' : l.kind === 'in' ? 'terminal__in' : undefined}>
            {l.text}
          </pre>
        ))}
        <label className="terminal__prompt">
          <span className="sr-only">{t('shell.title')}</span>
          <input
            ref={inputRef}
            className="terminal__input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            aria-label="shell"
          />
        </label>
      </div>
    </Window>
  );
};

export default Shell;
