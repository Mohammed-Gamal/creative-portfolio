#!/usr/bin/env node
/**
 * Bakes a snapshot of the GitHub profile into the bundle at build time.
 *
 * Why both this and the live fetch in the browser?
 *   - The snapshot means the projects section renders instantly, is in the HTML
 *     payload for crawlers, and still works when GitHub's unauthenticated rate
 *     limit (60/hour/IP) is exhausted or the API is down.
 *   - The live fetch means stars and "last pushed" are current for a visitor
 *     looking at the page three weeks after the last deploy.
 *
 * Failure here is never fatal: if the network is unavailable the existing
 * snapshot is kept, so a build on a plane still produces a working site.
 *
 * Set GITHUB_TOKEN to raise the rate limit (the GitHub Action does this with
 * its automatic token — no secret to configure).
 */

import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../src/data/github-snapshot.json');
const USER = process.env.GITHUB_USERNAME || 'Mohammed-Gamal';

const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': `${USER}-portfolio-build`,
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

/** Only the fields the UI actually reads — keeps the bundle small. */
const pickRepo = (r) => ({
  name: r.name,
  description: r.description,
  html_url: r.html_url,
  homepage: r.homepage || null,
  language: r.language,
  stargazers_count: r.stargazers_count,
  forks_count: r.forks_count,
  topics: r.topics || [],
  pushed_at: r.pushed_at,
  created_at: r.created_at,
  size: r.size,
  archived: r.archived,
  fork: r.fork,
  open_issues_count: r.open_issues_count,
});

/**
 * Node's global fetch ignores HTTP(S)_PROXY, which breaks builds behind a
 * corporate proxy. curl honours it, so fall back to curl once before giving up.
 */
function curlFallback(url) {
  const out = execFileSync(
    'curl',
    ['-sSL', '--max-time', '45', '-H', `Accept: ${headers.Accept}`, '-H', `User-Agent: ${headers['User-Agent']}`,
      ...(process.env.GITHUB_TOKEN ? ['-H', `Authorization: Bearer ${process.env.GITHUB_TOKEN}`] : []), url],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
  );
  return JSON.parse(out);
}

async function api(path) {
  const url = `https://api.github.com${path}`;
  try {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`GitHub ${res.status} on ${path}`);
    return await res.json();
  } catch (err) {
    try {
      return curlFallback(url);
    } catch {
      throw err;
    }
  }
}

async function main() {
  const [user, ...pages] = await Promise.all([
    api(`/users/${USER}`),
    api(`/users/${USER}/repos?per_page=100&sort=pushed&page=1`),
    api(`/users/${USER}/repos?per_page=100&sort=pushed&page=2`),
  ]);

  const repos = pages
    .flat()
    .filter((r) => !r.fork)
    .map(pickRepo)
    .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at));

  const languageTotals = {};
  for (const r of repos) if (r.language) languageTotals[r.language] = (languageTotals[r.language] || 0) + 1;

  const snapshot = {
    generatedAt: new Date().toISOString(),
    user: {
      login: user.login,
      name: user.name,
      bio: user.bio,
      avatar_url: user.avatar_url,
      html_url: user.html_url,
      public_repos: user.public_repos,
      followers: user.followers,
      created_at: user.created_at,
    },
    repos,
    languageTotals,
    totals: {
      repos: repos.length,
      stars: repos.reduce((n, r) => n + r.stargazers_count, 0),
      forks: repos.reduce((n, r) => n + r.forks_count, 0),
    },
  };

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(snapshot, null, 2) + '\n');
  console.log(
    `✓ github snapshot: ${repos.length} repos, ${snapshot.totals.stars} stars → src/data/github-snapshot.json`
  );
}

main().catch(async (err) => {
  console.warn(`! GitHub fetch failed (${err.message}).`);
  try {
    const existing = JSON.parse(await readFile(OUT, 'utf8'));
    console.warn(`  Keeping the snapshot from ${existing.generatedAt} — the build will still succeed.`);
  } catch {
    await mkdir(dirname(OUT), { recursive: true });
    await writeFile(
      OUT,
      JSON.stringify(
        { generatedAt: null, user: null, repos: [], languageTotals: {}, totals: { repos: 0, stars: 0, forks: 0 } },
        null,
        2
      ) + '\n'
    );
    console.warn('  No snapshot on disk — wrote an empty one. The site will fetch live in the browser instead.');
  }
});
