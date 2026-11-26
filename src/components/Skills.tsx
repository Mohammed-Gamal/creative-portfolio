import { useMemo, useState } from 'react';
import { clusters, skills, type ClusterId } from '../content/profile';
import { Reveal, Section, SectionHeading } from './ui';

/**
 * Skills as a 2-D embedding rather than a row of progress bars, because nobody
 * has ever believed "React — 85%".
 *
 * The coordinates are hand-placed, which is the joke: it looks like a
 * projection, it behaves like a projection, and it is entirely editorial. The
 * scatter is decoration — `aria-hidden` — and the same data is rendered as a
 * real grouped list that is visible on small screens and screen-reader-only on
 * large ones, so nothing depends on being able to see or point at it.
 */

const nearestNeighbours = (() => {
  const edges: [number, number][] = [];
  skills.forEach((a, i) => {
    const sameCluster = skills
      .map((b, j) => ({ j, b, d: Math.hypot(a.x - b.x, a.y - b.y) }))
      .filter((n) => n.j !== i && n.b.cluster === a.cluster)
      .sort((p, q) => p.d - q.d)
      .slice(0, 2);
    for (const n of sameCluster) if (i < n.j) edges.push([i, n.j]);
  });
  return edges;
})();

export function Skills() {
  const [hover, setHover] = useState<number | null>(null);
  const [activeCluster, setActiveCluster] = useState<ClusterId | null>(null);

  const grouped = useMemo(() => {
    const m = new Map<ClusterId, typeof skills>();
    for (const s of skills) m.set(s.cluster, [...(m.get(s.cluster) ?? []), s]);
    return [...m.entries()];
  }, []);

  const focusedCluster = hover !== null ? skills[hover].cluster : activeCluster;

  return (
    <Section id="skills">
      <SectionHeading
        id="skills-title"
        index="05"
        kicker="skills"
        title={
          <>
            A projection of
            <br />
            <span className="italic text-muted">what I know.</span>
          </>
        }
        lead="Related things sit near each other. The axes mean nothing — which is true of most embeddings people put in slides, so it felt honest."
      />

      {/* legend */}
      <Reveal>
        <div className="mb-5 flex flex-wrap gap-2">
          {(Object.keys(clusters) as ClusterId[]).map((id) => {
            const c = clusters[id];
            const on = activeCluster === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveCluster(on ? null : id)}
                onPointerEnter={() => setActiveCluster(id)}
                onPointerLeave={() => setActiveCluster((cur) => (cur === id && !on ? null : cur))}
                aria-pressed={on}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[0.6875rem] transition-colors ${
                  on ? 'border-accent/50 text-ink' : 'border-line text-dim hover:text-ink'
                }`}
              >
                <i className="size-2 rounded-full" style={{ background: c.color }} aria-hidden="true" />
                {c.label}
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* scatter — decorative, desktop only */}
      <Reveal>
        <div className="card relative hidden overflow-hidden md:block" aria-hidden="true">
          <div className="grid-paper relative h-[30rem] w-full">
            <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
              {nearestNeighbours.map(([i, j]) => {
                const a = skills[i];
                const b = skills[j];
                const dim = focusedCluster && a.cluster !== focusedCluster;
                return (
                  <line
                    key={`${i}-${j}`}
                    x1={`${a.x * 100}%`}
                    y1={`${a.y * 100}%`}
                    x2={`${b.x * 100}%`}
                    y2={`${b.y * 100}%`}
                    stroke={clusters[a.cluster].color}
                    strokeWidth={1}
                    opacity={dim ? 0.06 : 0.22}
                    style={{ transition: 'opacity .25s' }}
                  />
                );
              })}
            </svg>

            {skills.map((s, i) => {
              const c = clusters[s.cluster];
              const dim = focusedCluster !== null && s.cluster !== focusedCluster;
              const isHover = hover === i;
              return (
                <div
                  key={s.name}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${s.x * 100}%`,
                    top: `${s.y * 100}%`,
                    opacity: dim ? 0.25 : 1,
                    transition: 'opacity .25s',
                    zIndex: isHover ? 20 : 1,
                  }}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover((h) => (h === i ? null : h))}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="block rounded-full"
                      style={{
                        background: c.color,
                        width: isHover ? 13 : 8,
                        height: isHover ? 13 : 8,
                        boxShadow: isHover ? `0 0 0 5px color-mix(in oklab, ${c.color} 22%, transparent)` : 'none',
                        transition: 'all .22s cubic-bezier(.22,1,.36,1)',
                      }}
                    />
                    <span
                      className="whitespace-nowrap text-[0.78rem] transition-colors"
                      style={{ color: isHover ? 'var(--c-text)' : 'var(--c-muted)' }}
                    >
                      {s.name}
                    </span>
                  </div>
                  {isHover && s.note ? (
                    <p
                      className="absolute left-5 top-6 w-56 rounded-lg border border-line px-3 py-2 text-[0.75rem] leading-snug text-muted"
                      style={{ background: 'var(--c-surface)', boxShadow: 'var(--shadow-card)' }}
                    >
                      {s.note}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <p className="border-t border-line px-4 py-2.5 font-mono text-[0.625rem] text-dim">
            hover a point · {skills.length} dimensions reduced to 2, badly, on purpose
          </p>
        </div>
      </Reveal>

      {/* the real, accessible version */}
      <div className="md:sr-only">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {grouped.map(([id, list]) => (
            <Reveal key={id}>
              <div className="card h-full p-5">
                <h3 className="flex items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.14em]">
                  <i className="size-2 rounded-full" style={{ background: clusters[id].color }} aria-hidden="true" />
                  {clusters[id].label}
                </h3>
                <p className="mt-1.5 text-[0.8125rem] text-dim">{clusters[id].blurb}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {list.map((s) => (
                    <li
                      key={s.name}
                      className="rounded-full border border-line px-2.5 py-1 font-mono text-[0.6875rem] text-muted"
                    >
                      {s.name}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
