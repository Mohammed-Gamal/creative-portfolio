import {
  useCallback,
  useEffect,
  useRef,
  useState,
  createElement,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../lib/hooks';

/* ----------------------------------------------------------------- Reveal -- */

/**
 * Fade + lift into view, once.
 *
 * Deliberately not a library: one shared IntersectionObserver toggles a class
 * and CSS does the rest on the compositor. No animation library in the bundle,
 * no work on the main thread while scrolling. The reduced-motion rules in
 * index.css collapse the transition to nothing, so the class still applies and
 * content is never left invisible.
 */
let observer: IntersectionObserver | null = null;
const seen = new WeakSet<Element>();

function observe(el: Element) {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          seen.add(e.target);
          observer?.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 }
    );
  }
  observer.observe(el);
}

export function Reveal({
  children,
  delay = 0,
  className = '',
  as = 'div',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'li' | 'section' | 'span';
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (seen.has(el)) {
      el.classList.add('is-in');
      return;
    }
    observe(el);
    // Safety net: if the observer never fires (an old browser, a hidden
    // ancestor at mount) the content must not stay invisible.
    const t = window.setTimeout(() => el.classList.add('is-in'), 2500);
    return () => window.clearTimeout(t);
  }, []);

  return createElement(
    as,
    {
      ref,
      className: `reveal ${className}`,
      style: delay ? ({ transitionDelay: `${delay}s` } as CSSProperties) : undefined,
    },
    children
  );
}

/* --------------------------------------------------------------- Magnetic -- */

/**
 * Leans toward the pointer while it is nearby. Pure transform, so it costs the
 * compositor and nothing else. Disabled for coarse pointers and reduced motion.
 */
export function Magnetic({
  children,
  strength = 0.32,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        el.style.transform = `translate3d(${dx * strength}px, ${dy * strength}px, 0)`;
      });
    };
    const reset = () => {
      el.style.transform = 'translate3d(0,0,0)';
    };

    const parent = el.parentElement ?? el;
    parent.addEventListener('pointermove', onMove);
    parent.addEventListener('pointerleave', reset);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerleave', reset);
    };
  }, [strength, reduced]);

  return (
    <span
      ref={ref}
      className={className}
      style={{ display: 'inline-block', transition: 'transform .35s cubic-bezier(.22,1,.36,1)' }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------ ScrambleText */

const GLYPHS = '█▓▒░<>/\\[]{}*+=-_~$#@%&01';

/**
 * Decodes text character by character. Assistive technology always gets the
 * finished string from the wrapper's aria-label; only the visual layer churns.
 */
export function ScrambleText({
  text,
  className,
  trigger = 'mount',
  speed = 28,
  style,
}: {
  text: string;
  className?: string;
  trigger?: 'mount' | 'hover' | 'both';
  speed?: number;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const timer = useRef(0);

  const run = useCallback(() => {
    if (reduced) return;
    window.clearInterval(timer.current);
    let revealed = 0;
    const chars = [...text];
    timer.current = window.setInterval(() => {
      revealed += 1;
      if (revealed > chars.length) {
        window.clearInterval(timer.current);
        setDisplay(text);
        return;
      }
      setDisplay(
        chars
          .map((c, i) => (i < revealed || c === ' ' ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join('')
      );
    }, speed);
  }, [text, speed, reduced]);

  useEffect(() => {
    if (trigger === 'hover' || reduced) return;
    run();
    return () => window.clearInterval(timer.current);
  }, [run, trigger, reduced]);

  return (
    <span
      className={className}
      style={style}
      aria-label={text}
      onPointerEnter={trigger === 'hover' || trigger === 'both' ? run : undefined}
    >
      <span aria-hidden="true">{display}</span>
    </span>
  );
}

/* --------------------------------------------------------- SectionHeading -- */

export function SectionHeading({
  index,
  kicker,
  title,
  lead,
  id,
}: {
  index: string;
  kicker: string;
  title: ReactNode;
  lead?: ReactNode;
  id?: string;
}) {
  return (
    <header className="mb-10 md:mb-14">
      <Reveal>
        <div className="flex items-baseline gap-3">
          <span className="mono-label text-accent">{index}</span>
          <span className="mono-label">{kicker}</span>
          <span className="rule-fade flex-1 translate-y-[-3px]" />
        </div>
      </Reveal>
      <Reveal delay={0.06}>
        <h2 id={id} className="mt-4 font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1.04] tracking-[-0.01em]">
          {title}
        </h2>
      </Reveal>
      {lead ? (
        <Reveal delay={0.12}>
          <p className="mt-4 max-w-[58ch] text-[1.0625rem] leading-relaxed text-muted">{lead}</p>
        </Reveal>
      ) : null}
    </header>
  );
}

/* -------------------------------------------------------------------- Tag -- */

export function Tag({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'accent' }) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[0.6875rem] tracking-wide',
        tone === 'accent' ? 'border-accent/35 text-accent' : 'border-line text-muted',
      ].join(' ')}
      style={
        tone === 'accent'
          ? { backgroundColor: 'color-mix(in oklab, var(--c-accent-vivid) 10%, transparent)' }
          : undefined
      }
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ Shell -- */

export function Section({ id, children, className = '' }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`relative mx-auto w-full max-w-6xl px-5 py-16 outline-none sm:px-8 md:py-24 ${className}`}
    >
      {children}
    </section>
  );
}
