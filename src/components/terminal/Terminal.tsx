import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import { banner, complete, findCommand, nearest, type Ctx, type LineKind } from './commands';
import type { Repo } from '../../lib/github';
import { scrollToSection, useReducedMotion } from '../../lib/hooks';

type Line = { id: number; kind: LineKind; content: ReactNode };

const MAX_LINES = 500;
const QUICK = ['help', 'about', 'projects', 'skills', 'research', 'contact', 'neofetch'];

const kindClass: Record<LineKind, string> = {
  input: 'text-ink',
  out: 'text-muted',
  ok: 'text-teal',
  warn: 'text-accent',
  err: 'text-danger',
  dim: 'text-dim',
};

export type TerminalProps = {
  repos: Repo[];
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  variant?: 'inline' | 'overlay';
  onClose?: () => void;
  /** Overlay mounts already focused; the inline one waits to be clicked. */
  autoFocus?: boolean;
  /** Set while the overlay plays its short leaving transition. */
  closing?: boolean;
};

export function Terminal({ repos, theme, setTheme, variant = 'inline', onClose, autoFocus, closing }: TerminalProps) {
  const isOverlay = variant === 'overlay';
  const reduced = useReducedMotion();

  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIndex, setHistIndex] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);

  const nextId = useRef(0);
  const abortRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const draft = useRef('');

  const push = useCallback((content: ReactNode, kind: LineKind = 'out') => {
    setLines((prev) => {
      const next = [...prev, { id: nextId.current++, kind, content }];
      return next.length > MAX_LINES ? next.slice(next.length - MAX_LINES) : next;
    });
  }, []);

  /* Welcome banner, once. */
  useEffect(() => {
    if (lines.length) return;
    for (const node of banner(repos)) push(node, 'out');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Keep the newest line in view without yanking the whole page around. */
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const ctx = useMemo<Ctx>(
    () => ({
      print: push,
      clear: () => setLines([]),
      navigate: (id: string) => {
        // From the overlay, close first so the visitor can see where they land.
        if (isOverlay && onClose) window.setTimeout(onClose, 180);
        const moved = scrollToSection(id, false);
        // Hand the caret straight back, so a command that scrolls does not end
        // the session — you can keep typing the moment you arrive.
        if (moved && !isOverlay) window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 520);
        return moved;
      },
      open: (url: string) => {
        if (url.startsWith('./') || url.startsWith('/')) {
          // Local asset (a CV): same tab download behaviour is friendlier.
          const a = document.createElement('a');
          a.href = url;
          a.download = '';
          a.rel = 'noopener';
          document.body.appendChild(a);
          a.click();
          a.remove();
          return;
        }
        window.open(url, '_blank', 'noopener,noreferrer');
      },
      toggleTheme: (to) => setTheme(to ?? (theme === 'dark' ? 'light' : 'dark')),
      theme,
      repos,
      history,
      sleep: (ms: number) =>
        new Promise<void>((resolve) => {
          const t = window.setTimeout(resolve, reduced ? Math.min(ms, 40) : ms);
          // A pending Ctrl-C resolves the sleep early on the next tick.
          const check = window.setInterval(() => {
            if (abortRef.current) {
              window.clearTimeout(t);
              window.clearInterval(check);
              resolve();
            }
          }, 40);
          window.setTimeout(() => window.clearInterval(check), ms + 60);
        }),
      aborted: () => abortRef.current,
      close: onClose,
      isOverlay,
    }),
    [push, isOverlay, onClose, setTheme, theme, repos, history, reduced]
  );

  const submit = useCallback(
    async (raw: string) => {
      const input = raw.trim();
      push(
        <span>
          <Prompt />
          <span className="text-ink">{raw}</span>
        </span>,
        'input'
      );
      setValue('');
      setHistIndex(-1);
      if (!input) return;
      setHistory((h) => (h[h.length - 1] === input ? h : [...h, input]));

      const [name, ...args] = input.split(/\s+/);
      const command = findCommand(name);
      if (!command) {
        const guess = nearest(name);
        push(
          <span>
            command not found: <span className="text-ink">{name}</span>
            {guess ? (
              <>
                {' '}
                — did you mean <span className="text-accent">{guess}</span>?
              </>
            ) : null}
          </span>,
          'err'
        );
        if (!guess) push(<span className="text-dim">`help` lists everything that works.</span>, 'dim');
        return;
      }

      abortRef.current = false;
      const result = command.run(ctx, args, input);
      if (result instanceof Promise) {
        setBusy(true);
        try {
          await result;
        } catch {
          push('Something went wrong running that. It is not your fault.', 'err');
        } finally {
          setBusy(false);
          abortRef.current = false;
        }
      }
    },
    [ctx, push]
  );

  const onKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!busy) void submit(value);
      return;
    }
    if (e.key === 'c' && e.ctrlKey) {
      // Only hijack Ctrl-C when there is nothing selected to copy.
      if (window.getSelection()?.toString()) return;
      e.preventDefault();
      abortRef.current = true;
      push(
        <span>
          <Prompt />
          <span className="text-ink">{value}</span>
          <span className="text-danger">^C</span>
        </span>,
        'input'
      );
      setValue('');
      return;
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const { value: completed, options } = complete(value);
      if (completed !== value) setValue(completed);
      else if (options.length > 1) {
        push(
          <span>
            <Prompt />
            <span className="text-ink">{value}</span>
          </span>,
          'input'
        );
        push(<span className="text-dim">{options.join('   ')}</span>, 'dim');
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      if (!history.length) return;
      e.preventDefault();
      const i = histIndex === -1 ? history.length - 1 : Math.max(0, histIndex - 1);
      if (histIndex === -1) draft.current = value;
      setHistIndex(i);
      setValue(history[i]);
      return;
    }
    if (e.key === 'ArrowDown') {
      if (histIndex === -1) return;
      e.preventDefault();
      const i = histIndex + 1;
      if (i >= history.length) {
        setHistIndex(-1);
        setValue(draft.current);
      } else {
        setHistIndex(i);
        setValue(history[i]);
      }
      return;
    }
    if (e.key === 'Escape' && isOverlay) {
      e.preventDefault();
      onClose?.();
    }
  };

  /* Auto-grow the textarea so long commands wrap instead of scrolling away. */
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const body = (
    <div
      className={[
        'flex min-h-0 flex-col overflow-hidden border bg-bg-soft transition-colors',
        isOverlay ? 'h-full rounded-xl' : 'rounded-[14px]',
        // The frame is the focus indicator. A default outline on the input would
        // draw a box right across the prompt line, which looks like a bug.
        focused ? 'border-accent/60' : 'border-line',
      ].join(' ')}
      style={{
        boxShadow: focused
          ? 'var(--shadow-card), 0 0 0 3px color-mix(in oklab, var(--c-accent-vivid) 18%, transparent)'
          : 'var(--shadow-card)',
      }}
    >
      {/* title bar */}
      <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-3 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="block size-2.5 rounded-full" style={{ background: 'var(--c-danger)' }} />
          <i className="block size-2.5 rounded-full" style={{ background: 'var(--c-accent-vivid)' }} />
          <i className="block size-2.5 rounded-full" style={{ background: 'var(--c-teal)' }} />
        </span>
        <span className="ml-1 truncate font-mono text-[0.6875rem] text-dim">
          elfadel@portfolio — {isOverlay ? 'overlay' : 'zsh'} — {lines.length} lines
        </span>
        <span className="ml-auto flex items-center gap-2">
          {busy ? <span className="font-mono text-[0.625rem] text-accent">running… ctrl-c</span> : null}
          {isOverlay ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-dim transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="Close terminal"
            >
              <X size={14} />
            </button>
          ) : null}
        </span>
      </div>

      {/* scrollback */}
      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className={[
          'grid-paper overflow-y-auto overflow-x-hidden px-3.5 py-3 font-mono text-[0.8125rem] leading-[1.65] sm:px-4',
          // In the overlay the parent has a fixed height, so grow into it. Inline
          // there is no such parent, so the height has to be stated outright —
          // `flex-1` against an auto-height parent collapses to the content.
          isOverlay ? 'min-h-0 flex-1' : 'h-[24rem] sm:h-[30rem]',
        ].join(' ')}
      >
        <div className="flex flex-col gap-0.5">
          {lines.map((l) => (
            <div key={l.id} className={`${kindClass[l.kind]} break-words`}>
              {l.content}
            </div>
          ))}

          {/* live input line */}
          <div className="relative flex items-start">
            <div className="pointer-events-none min-w-0 flex-1 whitespace-pre-wrap break-words text-ink">
              <Prompt />
              {value}
              <span
                className={`animate-caret ml-px inline-block w-[0.55em] -translate-y-[1px] align-baseline ${
                  focused ? '' : 'opacity-40'
                }`}
                style={{ background: 'var(--c-accent-vivid)', height: '1.05em' }}
                aria-hidden="true"
              />
            </div>
            <textarea
              ref={inputRef}
              value={value}
              rows={1}
              onChange={(e) => setValue(e.target.value.replace(/\n/g, ''))}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              aria-label="Terminal input — type help and press Enter"
              className="terminal-input absolute inset-0 w-full resize-none overflow-hidden bg-transparent pl-[2.1em] font-mono text-[0.8125rem] leading-[1.65] text-transparent caret-transparent outline-none"
            />
          </div>
        </div>
      </div>

      {/* quick commands — discoverability on desktop, usability on mobile */}
      <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-line bg-surface px-3 py-2">
        {QUICK.map((c) => (
          <button
            key={c}
            type="button"
            disabled={busy}
            onClick={() => {
              inputRef.current?.focus();
              void submit(c);
            }}
            className="shrink-0 rounded-full border border-line px-2.5 py-1 font-mono text-[0.6875rem] text-muted transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-40"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );

  if (!isOverlay) return body;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6 ${
        closing ? 'is-closing' : 'fade-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Interactive terminal"
    >
      <button
        type="button"
        aria-label="Close terminal"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
      />
      <div className={`relative h-[min(80vh,38rem)] w-full max-w-3xl ${closing ? '' : 'pop-in'}`}>{body}</div>
    </div>
  );
}

const Prompt = () => (
  <span aria-hidden="true">
    <span className="text-teal">~</span>
    <span className="text-accent"> ❯ </span>
  </span>
);

/* -------------------------------------------------------------------------- */

/** Global ` / Ctrl-` / ⌘K opener, plus the floating launcher button. */
export function TerminalLauncher({ onOpen, open }: { onOpen: () => void; open: boolean }) {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (typing) return;
      if (e.key === '`' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpen]);

  if (open) return null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="rise no-print fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border border-line bg-surface/90 px-3.5 py-2.5 font-mono text-[0.75rem] text-muted shadow-lg backdrop-blur transition-colors hover:border-accent/60 hover:text-accent sm:bottom-6 sm:right-6"
      aria-label="Open the interactive terminal"
    >
      <span className="text-accent">❯</span>
      <span className="hidden sm:inline">terminal</span>
      <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[0.625rem] text-dim sm:inline">`</kbd>
    </button>
  );
}
