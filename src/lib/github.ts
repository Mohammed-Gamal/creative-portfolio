import { useEffect, useState } from 'react';
import snapshot from '../data/github-snapshot.json';
import { GITHUB_USERNAME } from '../content/profile';

export type Repo = {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  pushed_at: string;
  created_at: string;
  size: number;
  archived: boolean;
  fork: boolean;
  open_issues_count: number;
};

export type GitHubUser = {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  created_at: string;
};

export type Snapshot = {
  generatedAt: string | null;
  user: GitHubUser | null;
  repos: Repo[];
  languageTotals: Record<string, number>;
  totals: { repos: number; stars: number; forks: number };
};

export type Freshness = 'snapshot' | 'live' | 'cached';

const BAKED = snapshot as Snapshot;
const CACHE_KEY = 'gh-snapshot:v1';
const CACHE_TTL = 1000 * 60 * 60 * 6; // 6 hours — stars do not move that fast.

const summarise = (repos: Repo[], user: GitHubUser | null): Snapshot => {
  const languageTotals: Record<string, number> = {};
  for (const r of repos) if (r.language) languageTotals[r.language] = (languageTotals[r.language] ?? 0) + 1;
  return {
    generatedAt: new Date().toISOString(),
    user,
    repos,
    languageTotals,
    totals: {
      repos: repos.length,
      stars: repos.reduce((n, r) => n + r.stargazers_count, 0),
      forks: repos.reduce((n, r) => n + r.forks_count, 0),
    },
  };
};

function readCache(): Snapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { at, data } = JSON.parse(raw) as { at: number; data: Snapshot };
    if (Date.now() - at > CACHE_TTL) return null;
    return data?.repos?.length ? data : null;
  } catch {
    return null;
  }
}

/**
 * Live GitHub data with a build-time snapshot as the floor.
 *
 * The component tree never waits on the network: it renders the baked snapshot
 * immediately, then swaps in fresher data if the API answers. A rate limit, an
 * offline visitor or a GitHub outage simply means the page keeps showing the
 * snapshot — which is only ever as stale as the last deploy.
 */
export function useGitHub() {
  const [data, setData] = useState<Snapshot>(BAKED);
  const [freshness, setFreshness] = useState<Freshness>('snapshot');

  useEffect(() => {
    const cached = readCache();
    if (cached) {
      setData(cached);
      setFreshness('cached');
      return;
    }

    const controller = new AbortController();
    const init: RequestInit = {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    };
    const url = (p: number) => `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=pushed&page=${p}`;

    (async () => {
      try {
        const [userRes, p1, p2] = await Promise.all([
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, init),
          fetch(url(1), init),
          fetch(url(2), init),
        ]);
        if (!userRes.ok || !p1.ok || !p2.ok) throw new Error('rate limited or unavailable');

        const repos = ([...(await p1.json()), ...(await p2.json())] as Repo[])
          .filter((r) => !r.fork)
          .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at));
        if (!repos.length) throw new Error('empty');

        const next = summarise(repos, (await userRes.json()) as GitHubUser);
        setData(next);
        setFreshness('live');
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: next }));
        } catch {
          /* private mode, quota — the page is fine without a cache */
        }
      } catch {
        /* Keep the baked snapshot. Nothing to tell the visitor about. */
      }
    })();

    return () => controller.abort();
  }, []);

  return { data, freshness };
}

/* ------------------------------------------------------------------ utils -- */

/** GitHub's own language colours, for the languages that actually appear here. */
export const languageColor: Record<string, string> = {
  Python: '#3572A5',
  'Jupyter Notebook': '#DA5B0B',
  JavaScript: '#F1E05A',
  TypeScript: '#3178C6',
  'C++': '#F34B7D',
  C: '#555555',
  Rust: '#DEA584',
  Java: '#B07219',
  HTML: '#E34C26',
  CSS: '#563D7C',
  SCSS: '#C6538C',
  Vue: '#41B883',
  MATLAB: '#E16737',
  Prolog: '#74283C',
  Shell: '#89E051',
  Dockerfile: '#384D54',
};

export const colorFor = (lang: string | null) => (lang && languageColor[lang]) || 'var(--c-dim)';

const MINUTE = 60_000,
  HOUR = 60 * MINUTE,
  DAY = 24 * HOUR;

/** "3 days ago", "last month" — short enough to sit in a card corner. */
export function timeAgo(iso: string): string {
  const diff = Date.now() - Date.parse(iso);
  if (Number.isNaN(diff)) return '';
  if (diff < HOUR) return `${Math.max(1, Math.round(diff / MINUTE))}m ago`;
  if (diff < DAY) return `${Math.round(diff / HOUR)}h ago`;
  const days = Math.round(diff / DAY);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 18) return `${months}mo ago`;
  return `${Math.round(days / 365)}y ago`;
}

/** Repo names are kebab/snake/PascalCase in the wild; headings are not. */
export function prettyRepoName(name: string): string {
  return name
    .replace(/[-_.]+/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}
