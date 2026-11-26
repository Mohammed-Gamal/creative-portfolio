import { useCallback, useEffect, useRef, useState } from 'react';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Cursor } from './components/Cursor';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Nav } from './components/Nav';
import { Path } from './components/Path';
import { Projects } from './components/Projects';
import { Research } from './components/Research';
import { Skills } from './components/Skills';
import { Terminal, TerminalLauncher } from './components/terminal/Terminal';
import { TerminalSection } from './components/TerminalSection';
import { sections } from './content/profile';
import { useGitHub } from './lib/github';
import { useActiveSection, useKonami, useScrollProgress, useTheme } from './lib/hooks';

const SECTION_IDS = sections.map((s) => s.id);

export default function App() {
  const { theme, setTheme, toggle } = useTheme();
  const progress = useScrollProgress();
  const active = useActiveSection(SECTION_IDS);
  const { data, freshness } = useGitHub();

  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalClosing, setTerminalClosing] = useState(false);
  const [chaos, setChaos] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastClosing, setToastClosing] = useState(false);
  const toastTimer = useRef<number[]>([]);
  const restoreFocus = useRef<HTMLElement | null>(null);

  const say = useCallback((message: string, ms = 4200) => {
    toastTimer.current.forEach(window.clearTimeout);
    setToast(message);
    setToastClosing(false);
    toastTimer.current = [
      window.setTimeout(() => setToastClosing(true), ms),
      window.setTimeout(() => setToast(null), ms + 220),
    ];
  }, []);

  useEffect(() => () => toastTimer.current.forEach(window.clearTimeout), []);

  /* Konami cranks the optimiser's learning rate until it stops behaving. */
  const chaosRef = useRef(false);
  const setChaosMode = useCallback(
    (next: boolean) => {
      chaosRef.current = next;
      setChaos(next);
      say(
        next
          ? 'learning rate → 0.14. The optimiser is having a moment.'
          : 'learning rate restored. Sensible again.'
      );
    },
    [say]
  );
  useKonami(useCallback(() => setChaosMode(!chaosRef.current), [setChaosMode]));

  const openTerminal = useCallback(() => {
    restoreFocus.current = document.activeElement as HTMLElement | null;
    setTerminalClosing(false);
    setTerminalOpen(true);
  }, []);

  /* Stay mounted for one short beat so the overlay can animate out. */
  const closeTerminal = useCallback(() => {
    setTerminalClosing(true);
    window.setTimeout(() => {
      setTerminalOpen(false);
      setTerminalClosing(false);
      restoreFocus.current?.focus?.();
    }, 190);
  }, []);

  /* Lock the page behind the overlay without the layout jumping. */
  useEffect(() => {
    if (!terminalOpen) return;
    const { body } = document;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = body.style.overflow;
    const prevPad = body.style.paddingRight;
    body.style.overflow = 'hidden';
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPad;
    };
  }, [terminalOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && terminalOpen) closeTerminal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [terminalOpen, closeTerminal]);

  /* For whoever opens devtools — a surprising number of people do. */
  useEffect(() => {
    const head = 'color:#FFB454;font:600 13px ui-monospace,monospace';
    const body = 'color:#9e9eac;font:12px ui-monospace,monospace';

    console.log(
      '%c❯ elfadel@portfolio\n%cYou found the console. Press ` on the page for the real one.\nOpen to ML and software roles from 2027 — elfadelmohamed54@gmail.com',
      head,
      body
    );
  }, []);

  useEffect(() => {
    if (!chaos) return;
    const id = window.setTimeout(() => {
      chaosRef.current = false;
      setChaos(false);
    }, 15_000);
    return () => window.clearTimeout(id);
  }, [chaos]);

  return (
    <div className="grain relative min-h-dvh">
      <a href="#about" className="skip-link no-print">
        Skip to content
      </a>

      <Cursor />

      <Nav
        progress={progress}
        active={active}
        theme={theme}
        onToggleTheme={toggle}
        onOpenTerminal={openTerminal}
      />

      <main id="main" className="relative z-[2]">
        <Hero
          theme={theme}
          chaos={chaos}
          onOpenTerminal={openTerminal}
          stats={{ repos: data.totals.repos, stars: data.totals.stars }}
        />
        <About />
        <Projects repos={data.repos} freshness={freshness} generatedAt={data.generatedAt} />
        <Research />
        <Path />
        <Skills />
        <TerminalSection repos={data.repos} theme={theme} setTheme={setTheme} />
        <Contact />
      </main>

      <Footer converged={progress > 0.985} />

      <TerminalLauncher onOpen={openTerminal} open={terminalOpen} />

      {terminalOpen ? (
        <Terminal
          repos={data.repos}
          theme={theme}
          setTheme={setTheme}
          variant="overlay"
          autoFocus
          closing={terminalClosing}
          onClose={closeTerminal}
        />
      ) : null}

      {toast ? (
        <div className="no-print pointer-events-none fixed bottom-20 left-1/2 z-[60] w-[min(92vw,26rem)] -translate-x-1/2 sm:bottom-24">
          <div
            className={`rounded-xl border border-line px-4 py-3 text-center font-mono text-[0.75rem] text-ink ${
              toastClosing ? 'is-closing' : 'rise'
            }`}
            style={{ background: 'var(--c-surface)', boxShadow: 'var(--shadow-card)' }}
            role="status"
          >
            {toast}
          </div>
        </div>
      ) : null}
    </div>
  );
}
