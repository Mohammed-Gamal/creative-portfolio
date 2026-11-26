import type { Repo } from '../lib/github';
import { Terminal } from './terminal/Terminal';
import { Reveal, Section, SectionHeading } from './ui';

export function TerminalSection({
  repos,
  theme,
  setTheme,
}: {
  repos: Repo[];
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
}) {
  return (
    <Section id="terminal">
      <SectionHeading
        id="terminal-title"
        index="07"
        kicker="/dev/elfadel"
        title={
          <>
            Or just
            <br />
            <span className="italic text-muted">ask it yourself.</span>
          </>
        }
        lead="A shell that knows this site. Commands scroll the page as well as print — type projects and you will end up there. It runs entirely in your browser; there is no server to talk to."
      />

      <Reveal>
        <Terminal repos={repos} theme={theme} setTheme={setTheme} variant="inline" />
      </Reveal>

      <Reveal delay={0.08}>
        <p className="mt-4 font-mono text-[0.6875rem] leading-relaxed text-dim">
          Press <kbd className="rounded border border-line px-1.5 py-0.5 text-ink">`</kbd> anywhere on the page to open
          it as an overlay instead. <span className="text-muted">help</span> lists the ordinary commands; the
          interesting ones are not on that list.
        </p>
      </Reveal>
    </Section>
  );
}
