import { useCallback, useEffect, useRef, useState } from 'react';
import { useInViewport, useReducedMotion } from '../lib/hooks';

/* -------------------------------------------------------------------------- *
 * A real optimiser running on a real (if small) loss surface.
 *
 * Four Gaussian basins plus a quadratic bowl give a landscape with one global
 * minimum and three local ones, which is the whole point: drop the optimiser
 * somewhere unlucky and it converges to the wrong answer, visibly. That is a
 * more honest thing to put on an ML portfolio than a particle field.
 * -------------------------------------------------------------------------- */

type Basin = { a: number; cx: number; cy: number; s: number };

const BASINS: Basin[] = [
  { a: 1.25, cx: 0.3, cy: -0.22, s: 0.22 }, // global
  { a: 0.9, cx: -0.62, cy: 0.38, s: 0.3 },
  { a: 0.65, cx: 0.05, cy: 0.72, s: 0.26 },
  { a: 0.55, cx: -0.3, cy: -0.7, s: 0.22 },
];
const GLOBAL = BASINS[0];
const BOWL = 0.1;
const DOMAIN = 1.5;

const loss = (x: number, y: number) => {
  let v = BOWL * (x * x + y * y);
  for (const b of BASINS) v -= b.a * Math.exp(-((x - b.cx) ** 2 + (y - b.cy) ** 2) / b.s);
  return v;
};

const grad = (x: number, y: number): [number, number] => {
  let gx = 2 * BOWL * x;
  let gy = 2 * BOWL * y;
  for (const b of BASINS) {
    const e = b.a * Math.exp(-((x - b.cx) ** 2 + (y - b.cy) ** 2) / b.s);
    gx += (e * 2 * (x - b.cx)) / b.s;
    gy += (e * 2 * (y - b.cy)) / b.s;
  }
  return [gx, gy];
};

/** matplotlib's `plasma`, as eight anchors with linear interpolation between. */
const PLASMA: [number, number, number][] = [
  [13, 8, 135], [84, 2, 163], [139, 10, 165], [185, 50, 137],
  [219, 92, 104], [244, 136, 73], [254, 188, 43], [240, 249, 33],
];

function plasma(t: number): [number, number, number] {
  const u = Math.min(0.9999, Math.max(0, t)) * (PLASMA.length - 1);
  const i = Math.floor(u);
  const f = u - i;
  const a = PLASMA[i];
  const b = PLASMA[i + 1] ?? a;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

type Status = 'running' | 'global' | 'local';

export function LossLandscape({ theme, chaos }: { theme: 'dark' | 'light'; chaos: boolean }) {
  const { ref: holder, inView } = useInViewport<HTMLDivElement>('120px');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();

  const state = useRef({
    x: -0.9,
    y: 0.85,
    vx: 0,
    vy: 0,
    step: 0,
    trail: [] as [number, number][],
    settled: false,
  });
  const [readout, setReadout] = useState({ step: 0, loss: 0, status: 'running' as Status });

  const reinit = useCallback((x?: number, y?: number) => {
    const s = state.current;
    s.x = x ?? (Math.random() * 2 - 1) * DOMAIN * 0.92;
    s.y = y ?? (Math.random() * 2 - 1) * DOMAIN * 0.92;
    s.vx = 0;
    s.vy = 0;
    s.step = 0;
    s.settled = false;
    s.trail = [[s.x, s.y]];
    setReadout({ step: 0, loss: loss(s.x, s.y), status: 'running' });
  }, []);

  /* ------------------------------------------------- static field raster -- */
  const paintField = useCallback(
    (w: number, h: number) => {
      // Rendered small and scaled up: the surface is smooth, so a 1:3 raster is
      // indistinguishable once the browser interpolates it, and ~9× cheaper.
      const rw = Math.max(64, Math.round(w / 2));
      const rh = Math.max(64, Math.round(h / 2));
      const off = fieldRef.current ?? document.createElement('canvas');
      fieldRef.current = off;
      off.width = rw;
      off.height = rh;
      const ctx = off.getContext('2d');
      if (!ctx) return;

      const img = ctx.createImageData(rw, rh);
      const light = theme === 'light';
      let lo = Infinity;
      let hi = -Infinity;
      const vals = new Float32Array(rw * rh);
      for (let j = 0; j < rh; j++) {
        for (let i = 0; i < rw; i++) {
          const x = (i / (rw - 1)) * 2 * DOMAIN - DOMAIN;
          const y = DOMAIN - (j / (rh - 1)) * 2 * DOMAIN;
          const v = loss(x, y);
          vals[j * rw + i] = v;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      const LEVELS = 10;
      for (let p = 0; p < vals.length; p++) {
        const t = (vals[p] - lo) / (hi - lo || 1); // 0 at the global minimum
        const heat = 1 - t;
        let [r, g, b] = plasma(heat);

        // Falling off to near-black away from the minima keeps the panel from
        // reading as a bright rectangle next to the headline: the surface
        // glows where the loss is low and recedes everywhere else.
        // Light mode needs a gentler falloff: on paper, a steep ramp turns
        // everything but the minimum into an undifferentiated beige.
        const lift = light ? 0.1 + 0.9 * Math.pow(heat, 1.25) : 0.06 + 0.94 * Math.pow(heat, 2.1);
        r *= lift;
        g *= lift;
        b *= lift;

        // Contours: darken where the value crosses a quantisation boundary.
        const band = heat * LEVELS;
        const edge = Math.abs(band - Math.round(band));
        if (edge < 0.05) {
          // Contours brighten on dark and darken on light — either way they
          // read as lines drawn on the surface rather than part of the ramp.
          const k = light ? 0.62 : 1.75;
          const add = light ? 0 : 10;
          r = Math.min(255, r * k + add);
          g = Math.min(255, g * k + add);
          b = Math.min(255, b * k + add + 4);
        }

        if (light) {
          // Light mode inverts the logic: paper everywhere, warmth at the minimum.
          const ink = 1 - lift;
          r = r + (250 - r) * ink;
          g = g + (247 - g) * ink;
          b = b + (241 - b) * ink;
        }

        img.data[p * 4] = Math.min(255, r);
        img.data[p * 4 + 1] = Math.min(255, g);
        img.data[p * 4 + 2] = Math.min(255, b);
        img.data[p * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    [theme]
  );

  /* ---------------------------------------------------------- draw + step -- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const holderEl = holder.current;
    if (!canvas || !holderEl) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      const r = holderEl.getBoundingClientRect();
      w = Math.max(240, Math.round(r.width));
      h = Math.max(200, Math.round(r.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      paintField(w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(holderEl);

    const toPx = (x: number, y: number): [number, number] => [
      ((x + DOMAIN) / (2 * DOMAIN)) * w,
      ((DOMAIN - y) / (2 * DOMAIN)) * h,
    ];

    const advance = (n = 1) => {
      const s = state.current;
      const lr = chaos ? 0.14 : 0.055;
      const momentum = chaos ? 0.94 : 0.86;
      for (let k = 0; k < n; k++) {
        if (s.settled) break;
        const [gx, gy] = grad(s.x, s.y);
        s.vx = momentum * s.vx - lr * gx;
        s.vy = momentum * s.vy - lr * gy;
        s.x = Math.max(-DOMAIN, Math.min(DOMAIN, s.x + s.vx));
        s.y = Math.max(-DOMAIN, Math.min(DOMAIN, s.y + s.vy));
        s.step++;
        s.trail.push([s.x, s.y]);
        if (s.trail.length > 420) s.trail.shift();
        if (Math.hypot(s.vx, s.vy) < 6e-4 && s.step > 24) s.settled = true;
      }
    };

    const draw = () => {
      const ctx = canvas.getContext('2d');
      const field = fieldRef.current;
      if (!ctx || !field) return;
      const s = state.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(field, 0, 0, w, h);

      // Mark the global optimum so "did it get there?" is answerable at a glance.
      const [gxp, gyp] = toPx(GLOBAL.cx, GLOBAL.cy);
      ctx.strokeStyle = theme === 'light' ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gxp - 7, gyp);
      ctx.lineTo(gxp + 7, gyp);
      ctx.moveTo(gxp, gyp - 7);
      ctx.lineTo(gxp, gyp + 7);
      ctx.stroke();

      // Descent path, fading toward the tail.
      if (s.trail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < s.trail.length; i++) {
          const t = i / s.trail.length;
          const [x0, y0] = toPx(s.trail[i - 1][0], s.trail[i - 1][1]);
          const [x1, y1] = toPx(s.trail[i][0], s.trail[i][1]);
          ctx.strokeStyle =
            theme === 'light' ? `rgba(20,20,26,${0.1 + t * 0.6})` : `rgba(255,255,255,${0.08 + t * 0.72})`;
          ctx.lineWidth = 0.7 + t * 1.8;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }

      // The optimiser itself.
      const [px, py] = toPx(s.x, s.y);
      const halo = theme === 'light' ? '21,21,27' : '255,255,255';
      const glow = ctx.createRadialGradient(px, py, 0, px, py, 22);
      glow.addColorStop(0, `rgba(${halo},.85)`);
      glow.addColorStop(0.25, `rgba(${halo},.3)`);
      glow.addColorStop(1, `rgba(${halo},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme === 'light' ? '#15151b' : '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
    };

    let sinceReadout = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!inView) return;
      const s = state.current;
      advance(chaos ? 3 : 1);
      draw();
      if (++sinceReadout % 6 === 0 || s.settled) {
        const atGlobal = Math.hypot(s.x - GLOBAL.cx, s.y - GLOBAL.cy) < 0.3;
        setReadout({
          step: s.step,
          loss: loss(s.x, s.y),
          status: s.settled ? (atGlobal ? 'global' : 'local') : 'running',
        });
      }
    };

    if (!state.current.trail.length) reinit(-0.95, 0.9);

    if (reduced) {
      // No animation: solve it immediately and show the finished path.
      advance(600);
      draw();
      const s = state.current;
      setReadout({
        step: s.step,
        loss: loss(s.x, s.y),
        status: Math.hypot(s.x - GLOBAL.cx, s.y - GLOBAL.cy) < 0.3 ? 'global' : 'local',
      });
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [inView, paintField, reduced, reinit, theme, chaos, holder]);

  const dropAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 * DOMAIN - DOMAIN;
    const y = DOMAIN - ((e.clientY - r.top) / r.height) * 2 * DOMAIN;
    reinit(x, y);
  };

  const label =
    readout.status === 'running'
      ? 'descending'
      : readout.status === 'global'
        ? 'global minimum'
        : 'local minimum';

  return (
    <div className="card relative overflow-hidden">
      <div ref={holder} className="relative aspect-[5/4] w-full sm:aspect-[4/3]">
        <canvas
          ref={canvasRef}
          onPointerDown={dropAt}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full touch-none"
          style={{ cursor: 'crosshair' }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface to-transparent" />
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
        <dl className="flex items-center gap-5 font-mono text-[0.6875rem]">
          <div>
            <dt className="text-dim">step</dt>
            <dd className="tabular-nums text-ink">{String(readout.step).padStart(3, '0')}</dd>
          </div>
          <div>
            <dt className="text-dim">loss</dt>
            <dd className="tabular-nums text-ink">{readout.loss.toFixed(4)}</dd>
          </div>
          <div>
            <dt className="text-dim">state</dt>
            <dd
              className="truncate"
              style={{ color: readout.status === 'global' ? 'var(--c-teal)' : readout.status === 'local' ? 'var(--c-magenta)' : 'var(--c-accent)' }}
            >
              {label}
            </dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => reinit()}
          className="rounded-full border border-line px-3 py-1.5 font-mono text-[0.6875rem] text-muted transition-colors hover:border-accent/50 hover:text-accent"
        >
          re-initialise ↺
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        Gradient descent demo. Step {readout.step}, loss {readout.loss.toFixed(3)}, {label}.
      </p>
    </div>
  );
}
