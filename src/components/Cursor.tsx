import { useEffect, useRef } from 'react';
import { useFinePointer, useReducedMotion } from '../lib/hooks';

/**
 * A two-part cursor: a dot that tracks exactly, and a ring that lags behind
 * with a spring. The ring swells over anything clickable.
 *
 * Only mounts for fine pointers with motion enabled, and it writes
 * `data-cursor="custom"` on <html> so the stylesheet only hides the native
 * cursor when there is genuinely something to replace it with. Positioning is
 * done directly on the node inside a rAF loop rather than through React state,
 * so pointer movement never triggers a render.
 */
export function Cursor() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  const enabled = fine && !reduced;

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.dataset.cursor = 'custom';

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let scale = 1;
    let targetScale = 1;
    let visible = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!visible) {
        visible = true;
        if (dot.current) dot.current.style.opacity = '1';
        if (ring.current) ring.current.style.opacity = '1';
      }
      const el = e.target as HTMLElement | null;
      const interactive = !!el?.closest('a, button, input, textarea, select, [role="button"], summary, label');
      targetScale = interactive ? 2.1 : 1;
    };

    const onLeave = () => {
      visible = false;
      if (dot.current) dot.current.style.opacity = '0';
      if (ring.current) ring.current.style.opacity = '0';
    };

    const onDown = () => (targetScale = 0.8);
    const onUp = () => (targetScale = 1);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      scale += (targetScale - scale) * 0.16;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      if (ring.current)
        ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);

    return () => {
      cancelAnimationFrame(raf);
      delete root.dataset.cursor;
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-[70]">
      <div
        ref={ring}
        className="absolute left-0 top-0 size-7 rounded-full border opacity-0 transition-opacity duration-200"
        style={{ borderColor: 'color-mix(in oklab, var(--c-accent-vivid) 65%, transparent)' }}
      />
      <div
        ref={dot}
        className="absolute left-0 top-0 size-1.5 rounded-full opacity-0 transition-opacity duration-200"
        style={{ background: 'var(--c-accent-vivid)' }}
      />
    </div>
  );
}
