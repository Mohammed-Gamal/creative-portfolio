import { GraduationCap, Briefcase } from 'lucide-react';
import { timeline } from '../content/profile';
import { Reveal, Section, SectionHeading } from './ui';

export function Path() {
  return (
    <Section id="path">
      <SectionHeading
        id="path-title"
        index="04"
        kicker="education & teaching"
        title={
          <>
            Ismailia to Debrecen,
            <br />
            <span className="italic text-muted">in seven years.</span>
          </>
        }
        lead="Three of those years were spent on the other side of the desk, which turns out to be the fastest way to find the holes in what you know."
      />

      <ol className="relative">
        {/* the spine */}
        <span
          aria-hidden="true"
          className="absolute left-[7px] top-2 bottom-2 w-px md:left-[calc(9rem+35px)]"
          style={{ background: 'linear-gradient(var(--c-accent-vivid), var(--c-magenta) 45%, var(--c-violet))', opacity: 0.45 }}
        />

        {timeline.map((t, i) => {
          const Icon = t.kind === 'education' ? GraduationCap : Briefcase;
          return (
            <Reveal as="li" key={`${t.title}-${t.period}`} delay={Math.min(i * 0.04, 0.16)}>
              <div className="group relative flex gap-5 py-5 md:gap-7">
                <span className="mono-label hidden w-36 shrink-0 pt-1 text-right md:block">{t.period}</span>

                <span
                  className="relative z-10 mt-1 grid size-[15px] shrink-0 place-items-center rounded-full border-2 bg-bg transition-colors"
                  style={{ borderColor: 'var(--c-accent-vivid)' }}
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1 pb-1">
                  <p className="mono-label mb-1 md:hidden">{t.period}</p>
                  <h3 className="flex flex-wrap items-center gap-x-2 text-[1.0625rem] text-ink">
                    <Icon size={14} className="text-accent" aria-hidden="true" />
                    <span>{t.title}</span>
                    <span className="text-dim" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-display text-[1.15rem] text-muted">{t.org}</span>
                  </h3>
                  <p className="mt-1.5 max-w-[62ch] text-[0.9375rem] leading-relaxed text-muted">{t.detail}</p>
                  <p className="mt-1 font-mono text-[0.625rem] text-dim">{t.place}</p>
                </div>
              </div>
            </Reveal>
          );
        })}
      </ol>
    </Section>
  );
}
