import { ArrowUpRight, Check, Copy, Download, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cvs, identity, lookingFor, socials } from '../content/profile';
import { useCopy } from '../lib/hooks';
import { Magnetic, Reveal, Section, SectionHeading } from './ui';

/** Mohamed's local time, so a recruiter knows whether they are about to wake him. */
function LocalClock() {
  const [now, setNow] = useState('');
  useEffect(() => {
    const tick = () =>
      setNow(
        new Intl.DateTimeFormat('en-GB', {
          timeZone: identity.timezone,
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date())
      );
    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, []);
  const hour = Number(now.slice(0, 2));
  const awake = hour >= 8 && hour < 24;
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[0.6875rem] text-dim">
      <i
        className="size-1.5 rounded-full"
        style={{ background: awake ? 'var(--c-teal)' : 'var(--c-dim)' }}
        aria-hidden="true"
      />
      {now} in Debrecen — {awake ? 'probably awake' : 'probably asleep'}
    </span>
  );
}

export function Contact() {
  const { copied, copy } = useCopy();

  return (
    <Section id="contact">
      <SectionHeading
        id="contact-title"
        index="06"
        kicker="contact"
        title={
          <>
            Say something
            <br />
            <span className="italic text-muted">interesting.</span>
          </>
        }
        lead={identity.availability + '. I answer everything that is not a recruiter template.'}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Reveal>
          <div className="card relative h-full overflow-hidden p-6 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-16 -bottom-24 size-64 rounded-full opacity-[0.16] blur-3xl"
              style={{ background: 'radial-gradient(circle, var(--c-accent-vivid), transparent 70%)' }}
            />
            <div className="relative">
              <p className="mono-label">the direct route</p>
              <a
                href={`mailto:${identity.email}?subject=${encodeURIComponent('Hello Mohamed')}`}
                className="mt-3 block break-all font-display text-[clamp(1.4rem,4.4vw,2.35rem)] leading-tight transition-colors hover:text-accent"
              >
                {identity.email}
              </a>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Magnetic strength={0.2}>
                  <a
                    href={`mailto:${identity.email}?subject=${encodeURIComponent('Hello Mohamed')}`}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-bg"
                    style={{
                      background: 'linear-gradient(100deg, var(--c-violet), var(--c-magenta) 48%, var(--c-accent-vivid))',
                      boxShadow: '0 10px 30px -14px rgb(var(--c-glow) / 0.8)',
                    }}
                  >
                    <Mail size={15} /> Write to me
                  </a>
                </Magnetic>
                <button
                  type="button"
                  onClick={() => copy(identity.email)}
                  className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-3 text-sm text-muted transition-colors hover:border-accent/50 hover:text-accent"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy address'}
                </button>
              </div>

              <div className="mt-7 border-t border-line pt-5">
                <LocalClock />
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.04} className="lg:col-start-1 lg:row-start-2">
          <div className="card p-6 sm:p-8">
            <h3 className="mono-label">what I am looking for</h3>
            <dl className="mt-4 space-y-3.5">
              {lookingFor.map((l) => (
                <div key={l.k} className="flex flex-col gap-1 border-b border-line-soft pb-3.5 last:border-0 last:pb-0 sm:flex-row sm:gap-5">
                  <dt className="w-32 shrink-0 font-mono text-[0.6875rem] text-dim">{l.k.toLowerCase()}</dt>
                  <dd className="text-[0.9375rem] leading-relaxed text-muted">{l.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>

        <div className="grid gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Reveal delay={0.06}>
            <div className="card p-6">
              <h3 className="mono-label">elsewhere</h3>
              <ul className="mt-4 space-y-1">
                {socials.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="group flex items-baseline justify-between gap-4 rounded-lg px-2 py-2 transition-colors hover:bg-surface-2"
                    >
                      <span className="text-[0.9375rem] text-ink">{s.label}</span>
                      <span className="flex items-center gap-1.5 font-mono text-[0.75rem] text-dim transition-colors group-hover:text-accent">
                        {s.handle}
                        <ArrowUpRight size={12} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="card p-6">
              <h3 className="mono-label">cv — pick your flavour</h3>
              <ul className="mt-4 space-y-2">
                {cvs.map((c) => (
                  <li key={c.id}>
                    <a
                      href={c.file}
                      download
                      className="group flex items-start gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-2"
                    >
                      <Download size={14} className="mt-1 shrink-0 text-dim transition-colors group-hover:text-accent" />
                      <span>
                        <span className="block text-[0.9375rem] text-ink">{c.label}</span>
                        <span className="block text-[0.8125rem] leading-snug text-dim">{c.blurb}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
