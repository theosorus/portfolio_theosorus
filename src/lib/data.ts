import projectsJson from '../data/projects.json';
import careerJson from '../data/career.json';
import type { Project } from '../type';

// Data shaped for the shell (from portfolio_v2's lib/data.ts).

export interface CareerItem {
  start_date: string;
  end_date: string;
  title: string;
  title_en?: string;
  title_fr?: string;
  location: string;
  location_en?: string;
  location_fr?: string;
  group?: string;
}

export const PROJECTS = projectsJson.projects as Project[];
export const CAREER = careerJson as CareerItem[];
export const EXPERIENCE = CAREER.filter((c) => c.group !== 'education');

export const EMAIL = 'theocastillo@yahoo.com';
export const GITHUB_USER = 'theosorus';

export const SOCIALS = [
  { name: 'GitHub', href: 'https://github.com/theosorus' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/theo-castillo/' },
  { name: 'Hugging Face', href: 'https://huggingface.co/Gazeux33' },
  { name: 'Kaggle', href: 'https://www.kaggle.com/gazeux330000' },
];

export const isRealLink = (url: string | undefined): url is string => !!url && url !== 'none';
export const primaryUrl = (p: Project) => p.links.find(isRealLink);

// career.json stores dates as "Month Year", which Firefox's Date parser
// rejects, so parse that shape by hand.
const MONTHS: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
};

export function parseLooseDate(value: string): Date | null {
  const val = (value || '').trim();
  if (!val) return null;
  const m = val.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (m) {
    const month = MONTHS[m[1].toLowerCase()];
    if (month !== undefined) return new Date(Number(m[2]), month, 1);
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

export function localized(item: CareerItem, field: 'title' | 'location', lang: string): string {
  const v = item[`${field}_${lang}` as keyof CareerItem];
  return typeof v === 'string' ? v : item[field];
}

/** Organisation part of a location string ("CNES (...) - Toulouse" -> "CNES (...)"). */
export const orgOf = (location: string) => location.split(' - ')[0];
