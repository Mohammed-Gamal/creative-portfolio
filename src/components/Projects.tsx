import { ArrowUpRight, ExternalLink, GitBranch, GitFork, Search, Star } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react';
import { featured, learningRepos } from '../content/profile';
import { colorFor, prettyRepoName, timeAgo, type Freshness, type Repo } from '../lib/github';
import { Reveal, Section, SectionHeading, Tag } from './ui';

/* --------------------------------------------------------------- spotlight */

/** A soft light that follows the pointer across the card. One CSS variable. */
function Spotlight({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
      className={`group/spot relative isolate ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[14px] opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
        style={{
          background:
            'radial-gradient(220px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--c-accent-vivid) 14%, transparent), transparent 70%)',
        }}
      />
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- cards -- */

function FeaturedCard({ item, repo, index }: { item: (typeof featured)[number]; repo?: Repo; index: number }) {
  const href = item.repo ? `https://github.com/Mohammed-Gamal/${item.repo}` : item.demo?.url;
  const language = repo?.language;

  return (
    <Reveal delay={Math.min(index * 0.05, 0.2)} className="h-full">
      <Spotlight className="h-full">
        <article className="card flex h-full flex-col p-6 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent/35">
          <div className="flex items-start justify-between gap-4">
            <span className="mono-label text-accent">{item.kind}</span>
            <span className="font-mono text-[0.625rem] text-dim">{String(index + 1).padStart(2, '0')}</span>
          </div>

          <h3 className="mt-3 font-display text-[1.6rem] leading-tight">
            {href ? (
              <a href={href} target="_blank" rel="noreferrer noopener" className="group/t inline-flex items-start gap-1.5">
                {item.title}
                <ArrowUpRight
                  size={16}
                  className="mt-1.5 shrink-0 text-dim transition-transform duration-200 group-hover/t:-translate-y-0.5 group-hover/t:translate-x-0.5 group-hover/t:text-accent"
                />
              </a>
            ) : (
              item.title
            )}
          </h3>

          <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-muted">{item.summary}</p>

          <p
            className="mt-4 border-l-2 pl-3 text-[0.875rem] leading-relaxed text-ink/90"
            style={{ borderColor: 'color-mix(in oklab, var(--c-accent-vivid) 55%, transparent)' }}
          >
            {item.highlight}
          </p>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 font-mono text-[0.6875rem] text-dim">
            {language ? (
              <span className="inline-flex items-center gap-1.5">
                <i className="size-2 rounded-full" style={{ background: colorFor(language) }} aria-hidden="true" />
                {language}
              </span>
            ) : null}
            {repo ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <Star size={11} /> {repo.stargazers_count}
                </span>
                <span>updated {timeAgo(repo.pushed_at)}</span>
              </>
            ) : null}

            <span className="ml-auto flex items-center gap-3">
              {item.repo ? (
                <a
                  href={`https://github.com/Mohammed-Gamal/${item.repo}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-muted transition-colors hover:text-accent"
                >
                  <GitBranch size={12} /> repo
                </a>
              ) : null}
              {item.demo ? (
                <a
                  href={item.demo.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-accent"
                >
                  <ExternalLink size={12} /> {item.demo.label}
                </a>
              ) : null}
            </span>
          </div>
        </article>
      </Spotlight>
    </Reveal>
  );
}

function RepoRow({ repo }: { repo: Repo }) {
  return (
    <li>
      <a
        href={repo.html_url}
        target="_blank"
        rel="noreferrer noopener"
        className="group flex items-start gap-3 rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-line hover:bg-surface"
      >
        <i
          className="mt-[0.45rem] size-2 shrink-0 rounded-full"
          style={{ background: colorFor(repo.language) }}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-mono text-[0.875rem] text-ink transition-colors group-hover:text-accent">
              {repo.name}
            </span>
            <span className="font-mono text-[0.625rem] text-dim">{repo.language ?? '—'}</span>
          </span>
          {repo.description ? (
            <span className="mt-0.5 line-clamp-2 block text-[0.8125rem] leading-snug text-muted">
              {repo.description}
            </span>
          ) : (
            <span className="mt-0.5 block text-[0.8125rem] italic text-dim">{prettyRepoName(repo.name)}</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-3 pt-0.5 font-mono text-[0.6875rem] text-dim">
          {repo.stargazers_count > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Star size={10} /> {repo.stargazers_count}
            </span>
          ) : null}
          {repo.forks_count > 0 ? (
            <span className="inline-flex items-center gap-1">
              <GitFork size={10} /> {repo.forks_count}
            </span>
          ) : null}
          <span className="hidden sm:inline">{timeAgo(repo.pushed_at)}</span>
        </span>
      </a>
    </li>
  );
}

/* -------------------------------------------------------------- explorer -- */

type Sort = 'recent' | 'stars' | 'name';

export function Projects({ repos, freshness, generatedAt }: { repos: Repo[]; freshness: Freshness; generatedAt: string | null }) {
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('recent');
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(12);
  const deferred = useDeferredValue(query);

  const byName = useMemo(() => new Map(repos.map((r) => [r.name, r])), [repos]);

  const pool = useMemo(() => repos.filter((r) => showAll || !learningRepos.has(r.name)), [repos, showAll]);

  const languages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of pool) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [pool]);

  const filtered = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    const out = pool.filter((r) => {
      if (lang && r.language !== lang) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q) ||
        (r.language ?? '').toLowerCase().includes(q) ||
        r.topics.some((t) => t.includes(q))
      );
    });
    out.sort((a, b) =>
      sort === 'stars'
        ? b.stargazers_count - a.stargazers_count || Date.parse(b.pushed_at) - Date.parse(a.pushed_at)
        : sort === 'name'
          ? a.name.localeCompare(b.name)
          : Date.parse(b.pushed_at) - Date.parse(a.pushed_at)
    );
    return out;
  }, [pool, deferred, lang, sort]);

  const hiddenCount = repos.length - repos.filter((r) => !learningRepos.has(r.name)).length;

  const freshnessLabel =
    freshness === 'live'
      ? 'live from the GitHub API'
      : freshness === 'cached'
        ? 'from your browser cache, refreshed every 6 hours'
        : generatedAt
          ? `from a snapshot taken ${timeAgo(generatedAt)}`
          : 'from the bundled snapshot';

  return (
    <Section id="projects">
      <SectionHeading
        id="projects-title"
        index="02"
        kicker="projects"
        title={
          <>
            Things I built
            <br />
            <span className="italic text-muted">and finished.</span>
          </>
        }
        lead="Six worth your attention first, then every public repository I have, searchable. Stars and dates come straight from GitHub."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {featured.map((f, i) => (
          <FeaturedCard key={f.title} item={f} repo={f.repo ? byName.get(f.repo) : undefined} index={i} />
        ))}
      </div>

      {/* ------------------------------------------------------- explorer -- */}
      <Reveal>
        <div className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="font-display text-[1.75rem] leading-tight">Everything else</h3>
              <p className="mt-1 text-sm text-muted">
                {repos.length} public repositories, {freshnessLabel}.
              </p>
            </div>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Search repositories</span>
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(12);
                }}
                placeholder="Search name, description, language…"
                className="w-full rounded-full border border-line bg-surface py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-dim focus:border-accent/60 focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(null)}
              aria-pressed={lang === null}
              className={`rounded-full border px-3 py-1.5 font-mono text-[0.6875rem] transition-colors ${
                lang === null ? 'border-accent/50 text-accent' : 'border-line text-dim hover:text-ink'
              }`}
            >
              all
            </button>
            {languages.map(([name, count]) => (
              <button
                key={name}
                type="button"
                onClick={() => setLang(lang === name ? null : name)}
                aria-pressed={lang === name}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[0.6875rem] transition-colors ${
                  lang === name ? 'border-accent/50 text-accent' : 'border-line text-dim hover:text-ink'
                }`}
              >
                <i className="size-1.5 rounded-full" style={{ background: colorFor(name) }} aria-hidden="true" />
                {name}
                <span className="text-dim">{count}</span>
              </button>
            ))}

            <div className="ml-auto flex items-center gap-2">
              <label className="flex items-center gap-2 font-mono text-[0.6875rem] text-dim">
                sort
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  className="rounded-lg border border-line bg-surface px-2 py-1.5 text-ink focus:border-accent/60 focus:outline-none"
                >
                  <option value="recent">recent</option>
                  <option value="stars">stars</option>
                  <option value="name">name</option>
                </select>
              </label>
            </div>
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-1 md:grid-cols-2">
            {filtered.slice(0, limit).map((r) => (
              <RepoRow key={r.name} repo={r} />
            ))}
          </ul>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-dim">
              Nothing matches that. {lang ? 'Try clearing the language filter.' : 'Try a shorter query.'}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <p className="font-mono text-[0.6875rem] text-dim">
              showing {Math.min(limit, filtered.length)} / {filtered.length}
              {!showAll && hiddenCount > 0 ? ` · ${hiddenCount} early tutorial repos hidden` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {limit < filtered.length ? (
                <button
                  type="button"
                  onClick={() => setLimit((n) => n + 18)}
                  className="rounded-full border border-line px-4 py-2 font-mono text-[0.6875rem] text-muted transition-colors hover:border-accent/50 hover:text-accent"
                >
                  show more
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setShowAll((v) => !v);
                  setLimit(12);
                }}
                className="rounded-full border border-line px-4 py-2 font-mono text-[0.6875rem] text-muted transition-colors hover:border-accent/50 hover:text-accent"
              >
                {showAll ? 'hide the 2022 archive' : 'include everything from 2019 on'}
              </button>
              <a
                href="https://github.com/Mohammed-Gamal?tab=repositories"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 font-mono text-[0.6875rem] text-muted transition-colors hover:border-accent/50 hover:text-accent"
              >
                <GitBranch size={12} /> all on github
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
