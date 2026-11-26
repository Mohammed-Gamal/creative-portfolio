import { Moon, Sun, TerminalSquare } from 'lucide-react';
import { sections } from '../content/profile';
import { scrollToSection } from '../lib/hooks';

/**
 * The scroll indicator is a training curve: `loss` falls as you read and the
 * bar empties, reaching `converged` at the footer. It is a progress bar that
 * happens to be a joke, which is the whole design brief in miniature.
 */
function lossFor(progress: number) {
  return Math.max(0.0007, (1 - progress) ** 1.7 * 0.92 + 0.0007);
}

export function Nav({
  progress,
  active,
  theme,
  onToggleTheme,
  onOpenTerminal,
}: {
  progress: number;
  active: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenTerminal: () => void;
}) {
  const loss = lossFor(progress);
  const converged = progress > 0.985;

  return (
    <header className="no-print fixed inset-x-0 top-0 z-30">
      <div
        className="border-b border-line/80 backdrop-blur-xl"
        style={{ background: 'color-mix(in oklab, var(--c-bg) 78%, transparent)' }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group flex shrink-0 items-center gap-2"
            aria-label="Back to top"
          >
            <span
              className="grid size-7 place-items-center rounded-md font-mono text-[0.6875rem] font-bold text-bg transition-transform group-hover:-rotate-6"
              style={{ background: 'linear-gradient(135deg, var(--c-violet), var(--c-magenta) 55%, var(--c-accent-vivid))' }}
            >
              EM
            </span>
            <span className="hidden font-display text-[1.0625rem] leading-none sm:block">Elfadel</span>
          </a>

          <nav
            aria-label="Sections"
            className="min-w-0 flex-1"
            style={{
              // Fades the right edge so it is obvious the row scrolls on a phone.
              maskImage: 'linear-gradient(90deg, #000 85%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, #000 85%, transparent)',
            }}
          >
            <ul className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {sections.map((s) => {
                const on = active === s.id;
                return (
                  <li key={s.id} className="shrink-0">
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(s.id);
                      }}
                      aria-current={on ? 'true' : undefined}
                      className={[
                        'relative rounded-full px-2.5 py-1.5 font-mono text-[0.6875rem] tracking-wide transition-colors',
                        on ? 'text-accent' : 'text-dim hover:text-ink',
                      ].join(' ')}
                    >
                      {on ? (
                        <span
                          className="absolute inset-0 rounded-full border border-accent/30"
                          style={{ background: 'color-mix(in oklab, var(--c-accent-vivid) 9%, transparent)' }}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span className="relative">{s.label.toLowerCase()}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* loss readout */}
          <div
            className="hidden shrink-0 items-center gap-2 font-mono text-[0.6875rem] md:flex"
            title="Scroll progress, expressed the only way that felt right"
          >
            <span className="text-dim">loss</span>
            <span className="tabular-nums" style={{ color: converged ? 'var(--c-teal)' : 'var(--c-accent)' }}>
              {converged ? 'converged ✓' : loss.toFixed(4)}
            </span>
            <span className="relative block h-1 w-14 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <span
                className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(2, (1 - progress) * 100)}%`,
                  background: converged
                    ? 'var(--c-teal)'
                    : 'linear-gradient(90deg, var(--c-violet), var(--c-magenta), var(--c-accent-vivid))',
                }}
              />
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenTerminal}
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-dim transition-colors hover:border-accent/50 hover:text-accent"
            aria-label="Open the interactive terminal (backtick)"
          >
            <TerminalSquare size={15} />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-line text-dim transition-colors hover:border-accent/50 hover:text-accent"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>

      {/* hairline progress, for anyone who wants the boring version */}
      <div
        className="h-px origin-left"
        style={{
          transform: `scaleX(${progress})`,
          background: 'linear-gradient(90deg, var(--c-violet), var(--c-magenta), var(--c-accent-vivid))',
        }}
        aria-hidden="true"
      />
    </header>
  );
}
