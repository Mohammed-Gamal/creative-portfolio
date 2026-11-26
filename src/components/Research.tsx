import { Award, FileText, Quote } from 'lucide-react';
import { awards, publications } from '../content/profile';
import { Reveal, Section, SectionHeading, Tag } from './ui';

export function Research() {
  return (
    <Section id="research">
      <SectionHeading
        id="research-title"
        index="03"
        kicker="research & recognition"
        title={
          <>
            Work that went
            <br />
            <span className="italic text-muted">through review.</span>
          </>
        }
        lead="One peer-reviewed paper so far, out of the project that started everything else."
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
        {publications.map((p) => (
          <Reveal key={p.doi}>
            <article className="card relative h-full overflow-hidden p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full opacity-[0.14] blur-3xl"
                style={{ background: 'radial-gradient(circle, var(--c-magenta), transparent 70%)' }}
              />
              <div className="relative">
                <span className="mono-label flex items-center gap-2 text-accent">
                  <FileText size={12} /> conference paper · {p.year}
                </span>
                <h3 className="mt-4 font-display text-[clamp(1.45rem,3.4vw,2.1rem)] leading-[1.15]">{p.title}</h3>
                <p className="mt-4 max-w-[52ch] text-[0.9375rem] leading-relaxed text-muted">{p.note}</p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-2 rounded-full border border-accent/40 px-4 py-2 font-mono text-[0.6875rem] text-accent transition-colors hover:bg-accent/10"
                    style={{ backgroundColor: 'color-mix(in oklab, var(--c-accent-vivid) 7%, transparent)' }}
                  >
                    doi:{p.doi}
                  </a>
                  <span className="font-mono text-[0.6875rem] text-dim">{p.venue}</span>
                </div>

                <div className="mt-6 flex flex-wrap gap-1.5">
                  <Tag tone="accent">CNN</Tag>
                  <Tag>Real-time inference</Tag>
                  <Tag>Variable lighting</Tag>
                  <Tag>OpenCV</Tag>
                </div>
              </div>
            </article>
          </Reveal>
        ))}

        <Reveal delay={0.08}>
          <div className="card h-full p-6 sm:p-7">
            <h3 className="mono-label flex items-center gap-2">
              <Award size={12} /> recognition
            </h3>
            <ol className="mt-5 space-y-5">
              {awards.map((a) => (
                <li key={a.title} className="relative border-l border-line pl-5">
                  <span
                    className="absolute -left-[4.5px] top-1.5 size-2 rounded-full"
                    style={{ background: 'var(--c-accent-vivid)' }}
                    aria-hidden="true"
                  />
                  <p className="font-mono text-[0.625rem] text-dim">{a.year}</p>
                  <p className="mt-1 text-[0.9375rem] leading-snug text-ink">{a.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{a.detail}</p>
                </li>
              ))}
            </ol>

            <figure className="mt-7 border-t border-line pt-5">
              <Quote size={14} className="text-dim" aria-hidden="true" />
              <blockquote className="mt-2 font-display text-[1.0625rem] italic leading-snug text-muted">
                Research is creating new knowledge.
              </blockquote>
              <figcaption className="mt-2 font-mono text-[0.625rem] text-dim">
                — the line at the top of my academic CV, and the reason it is there
              </figcaption>
            </figure>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
