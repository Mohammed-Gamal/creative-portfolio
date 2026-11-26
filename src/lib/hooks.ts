import { useCallback, useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ theme -- */

export type Theme = 'dark' | 'light';

const THEME_KEY = 'theme';

export function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* private mode */
    }
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  return { theme, setTheme, toggle };
}

/* ------------------------------------------------------------ environment -- */

export function useMediaQuery(query: string, fallback = false) {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? fallback : window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** Every animation in the app asks this before doing anything. */
export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

/** True only for devices that can actually hover — gates the custom cursor. */
export const useFinePointer = () => useMediaQuery('(hover: hover) and (pointer: fine)');

/* ----------------------------------------------------------------- scroll -- */

/**
 * Document scroll progress, 0 → 1, sampled on animation frames rather than on
 * every scroll event so a fast trackpad cannot flood React with renders.
 */
export function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return progress;
}

/** Which section is currently in the reading position — drives the nav state. */
export function useActiveSection(ids: readonly string[]) {
  // Starts empty on purpose: at the top of the page nothing is "current" yet.
  const [active, setActive] = useState<string>('');
  useEffect(() => {
    const seen = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        let best = '';
        let bestRatio = 0;
        for (const [id, ratio] of seen) if (ratio > bestRatio) ((best = id), (bestRatio = ratio));
        setActive(best);
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.15, 0.4, 0.75, 1] }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

/**
 * Honours the OS reduced-motion setting, which `scroll-behavior: smooth` also
 * does. Focus follows the viewport by default so a keyboard user does not land
 * nowhere — except when the caller is the terminal, which keeps its own input
 * focused so the visitor can carry on typing.
 */
export function scrollToSection(id: string, moveFocus = true) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (moveFocus) {
    el.setAttribute('tabindex', '-1');
    window.setTimeout(() => el.focus({ preventScroll: true }), 420);
  }
  return true;
}

/* ------------------------------------------------------------------ misc --- */

export function useCopy(resetAfter = 1800) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const copy = useCallback(
    async (text: string, key = text) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Clipboard API needs a secure context; fall back to the old trick.
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
        } catch {
          /* give up quietly */
        }
        ta.remove();
      }
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), resetAfter);
    },
    [resetAfter]
  );
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { copied, copy };
}

const KONAMI = [
  'ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a',
];

/** The oldest easter egg there is. Fires `onUnlock` and never nags. */
export function useKonami(onUnlock: () => void) {
  useEffect(() => {
    let i = 0;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = key === KONAMI[i] ? i + 1 : key === KONAMI[0] ? 1 : 0;
      if (i === KONAMI.length) {
        i = 0;
        onUnlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onUnlock]);
}

/** Pauses expensive canvas work when it scrolls out of view. */
export function useInViewport<T extends Element>(margin = '200px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return { ref, inView };
}
