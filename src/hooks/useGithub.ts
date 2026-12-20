// From portfolio_v2 (used by the shell's "stats").
import { useEffect, useState } from 'react';
import { GITHUB_USER } from '../lib/data';

export interface GithubStats {
  totalStars: number;
  publicRepos: number;
  /** Stars per repo name, lowercased. */
  stars: Record<string, number>;
}

const CACHE_KEY = 'gh_stats_v1';
const TTL = 60 * 60 * 1000;

let inflight: Promise<GithubStats | null> | null = null;

function readCache(): GithubStats | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    return Date.now() - ts < TTL ? data : null;
  } catch {
    return null;
  }
}

async function load(): Promise<GithubStats | null> {
  const cached = readCache();
  if (cached) return cached;
  // One unauthenticated call covers every repo: well under the 60 req/h limit.
  const res = await fetch(
    `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner`,
    { headers: { Accept: 'application/vnd.github+json' } },
  );
  if (!res.ok) return null;
  const repos: { name: string; stargazers_count: number; fork: boolean }[] = await res.json();
  const stars: Record<string, number> = {};
  let totalStars = 0;
  let publicRepos = 0;
  for (const r of repos) {
    stars[r.name.toLowerCase()] = r.stargazers_count;
    if (!r.fork) {
      publicRepos += 1;
      totalStars += r.stargazers_count;
    }
  }
  const data = { totalStars, publicRepos, stars };
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    /* storage full or unavailable */
  }
  return data;
}

/** GitHub numbers for the profile, fetched once per session and shared. */
export function useGithub(): GithubStats | null {
  const [stats, setStats] = useState<GithubStats | null>(() => readCache());

  useEffect(() => {
    if (stats) return;
    let alive = true;
    inflight ??= load().catch(() => null);
    inflight.then((data) => {
      if (alive) setStats(data);
    });
    return () => {
      alive = false;
    };
  }, [stats]);

  return stats;
}
