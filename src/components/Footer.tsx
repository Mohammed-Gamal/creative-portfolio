import { ArrowUp } from 'lucide-react';
import { identity, socials } from '../content/profile';

export function Footer({ converged }: { converged: boolean }) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-10 border-t border-line">
      {/* The marquee that signs the whole conceit off. */}
      <div className="overflow-hidden border-b border-line py-3" aria-hidden="true">
        <div className="animate-marquee flex w-max gap-10 font-mono text-[0.6875rem] text-dim">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k} className="flex shrink-0 gap-10">
              {[
                'epoch 1/1',
                'loss ↓ 0.0007',
                'converged ✓',
                'no early stopping',
                'gradient descent, eventually',
                'built in Debrecen',
                'press ` for a terminal',
                '↑ ↑ ↓ ↓ ← → ← → B A',
              ].map((t) => (
                <span key={t} className="shrink-0">
                  {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <p className="font-display text-2xl leading-tight">{identity.name}</p>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
            {converged ? (
              <>
                You reached the minimum. <span style={{ color: 'var(--c-teal)' }}>Converged ✓</span>
              </>
            ) : (
              'Still descending.'
            )}{' '}
            Thanks for scrolling all of it — most people stop at the projects.
          </p>
          <p className="mt-4 font-mono text-[0.6875rem] leading-relaxed text-dim">
            Built with React, Tailwind and far too much care about a blinking cursor. No trackers, no cookie banner,
            nothing stored but your theme preference.
          </p>
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:gap-12">
          <div>
            <p className="mono-label">elsewhere</p>
            <ul className="mt-3 space-y-1.5">
              {socials.slice(0, 4).map((s) => (
                <li key={s.id}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-[0.875rem] text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mono-label">try typing</p>
            <ul className="mt-3 space-y-1.5 font-mono text-[0.8125rem] text-muted">
              <li>
                <span className="text-accent">❯</span> train
              </li>
              <li>
                <span className="text-accent">❯</span> neofetch
              </li>
              <li>
                <span className="text-accent">❯</span> sudo hire me
              </li>
              <li className="text-dim">…and a few you have to find</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-5 sm:px-8">
        <p className="font-mono text-[0.625rem] text-dim">
          © {year} {identity.name}. Source on{' '}
          <a
            href="https://github.com/Mohammed-Gamal"
            target="_blank"
            rel="noreferrer noopener"
            className="underline underline-offset-2 hover:text-accent"
          >
            GitHub
          </a>
          .
        </p>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-2 font-mono text-[0.625rem] text-dim transition-colors hover:border-accent/50 hover:text-accent"
        >
          <ArrowUp size={12} /> re-initialise
        </button>
      </div>
    </footer>
  );
}
