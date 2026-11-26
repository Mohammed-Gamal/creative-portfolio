import { ArrowDown, Mail, Terminal as TerminalIcon } from 'lucide-react';
import { bio, identity } from '../content/profile';
import { scrollToSection } from '../lib/hooks';
import { LossLandscape } from './LossLandscape';
import { Magnetic, ScrambleText } from './ui';

export function Hero({
  theme,
  chaos,
  onOpenTerminal,
  stats,
}: {
  theme: 'dark' | 'light';
  chaos: boolean;
  onOpenTerminal: () => void;
  stats: { repos: number; stars: number };
}) {
  const facts: [string, string][] = [
    ['repositories', String(stats.repos)],
    ['msc gpa', '5.0 / 5.0'],
    ['published', '1 paper'],
    ['teaching', '3 years'],
  ];

  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-12 md:pt-36 md:pb-20">
      {/* Soft plasma bloom behind the headline. Pure CSS, no paint cost worth measuring. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[42rem] w-[72rem] -translate-x-1/2 opacity-[0.22] blur-[90px]"
        style={{
          background:
            'radial-gradient(45% 55% at 30% 45%, var(--c-violet), transparent 70%), radial-gradient(40% 50% at 62% 35%, var(--c-magenta), transparent 70%), radial-gradient(35% 45% at 78% 62%, var(--c-accent-vivid), transparent 70%)',
        }}
      />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
        <div>
          <p className="rise mono-label flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex size-1.5">
                <span
                  className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70"
                  style={{ background: 'var(--c-teal)' }}
                />
                <span className="relative inline-flex size-1.5 rounded-full" style={{ background: 'var(--c-teal)' }} />
              </span>
              <span style={{ color: 'var(--c-teal)' }}>available for 2027 roles</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{identity.location}</span>
          </p>

          <h1
            className="rise mt-5 font-display text-[clamp(2.9rem,9vw,5.4rem)] leading-[0.95] tracking-[-0.02em]"
            style={{ animationDelay: '.06s' }}
          >
            <ScrambleText text={identity.name} speed={34} className="block" />
            <span className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 text-[clamp(1.05rem,2.6vw,1.5rem)] leading-tight text-muted">
              <span className="plasma-text font-sans font-medium">{identity.role}</span>
              <span className="text-dim" aria-hidden="true">
                /
              </span>
              <span className="italic">{identity.discipline}</span>
            </span>
          </h1>

          <p
            className="rise mt-6 max-w-[46ch] text-[1.0625rem] leading-relaxed text-muted sm:text-[1.125rem]"
            style={{ animationDelay: '.18s' }}
          >
            {bio.lede}
          </p>

          <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: '.26s' }}>
            <Magnetic>
              <button
                type="button"
                onClick={() => scrollToSection('projects')}
                className="group inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-bg transition-shadow"
                style={{
                  background: 'linear-gradient(100deg, var(--c-violet), var(--c-magenta) 48%, var(--c-accent-vivid))',
                  boxShadow: '0 10px 30px -14px rgb(var(--c-glow) / 0.8)',
                }}
              >
                See the work
                <ArrowDown size={15} className="transition-transform group-hover:translate-y-0.5" />
              </button>
            </Magnetic>

            <Magnetic strength={0.22}>
              <button
                type="button"
                onClick={onOpenTerminal}
                className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm text-ink transition-colors hover:border-accent/60 hover:text-accent"
              >
                <TerminalIcon size={15} />
                Open the terminal
                <kbd className="ml-1 hidden rounded border border-line px-1.5 py-0.5 font-mono text-[0.625rem] text-dim sm:inline">
                  `
                </kbd>
              </button>
            </Magnetic>

            <a
              href={`mailto:${identity.email}`}
              className="inline-flex items-center gap-2 px-2 py-3 text-sm text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
            >
              <Mail size={15} />
              Email
            </a>
          </div>

          <dl
            className="rise mt-10 grid max-w-md grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 sm:grid-cols-4"
            style={{ animationDelay: '.36s' }}
          >
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="mono-label">{k}</dt>
                <dd className="mt-1 font-display text-2xl leading-none tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rise" style={{ animationDelay: '.12s' }}>
          <LossLandscape theme={theme} chaos={chaos} />
          <p className="mt-3 max-w-[40ch] text-[0.8125rem] leading-relaxed text-dim">
            Gradient descent on a surface with one global minimum and three traps. Click anywhere to drop the optimiser
            somewhere new — it does not always find the right answer, which is the point.
          </p>
        </div>
      </div>
    </section>
  );
}
