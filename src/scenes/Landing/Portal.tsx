import { useEffect, useRef, type ReactNode } from 'react';
import { useExperience } from '@/store/useExperience';

// The way in. The sound circle of the first screen IS the door: on the last beat a hole
// opens inside it, the world already shines through, and the circle grows over the
// screen with its rings of light on the edge.
//
// Only transform and opacity move, as ready-made keyframes, so the graphics card plays
// it on its own while the page behind it is built. The hole is a round box that grows;
// its content shrinks by the same amount, so the world itself stands still.

const COLOURS = ['#5de5e0', '#8b7bf7', '#ff5db1'];
const SIZE = 448;
const EDGE = 0.93; // where the bright line of a ring is, in parts of its radius
const CIRCLE = 114; // the radius of the sound circle in px (WaveRing: 380 * 0.3)
const LENGTH = 1950; // ms
const STEPS = 72;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const out = (v: number) => 1 - Math.pow(1 - v, 3);

/** The radius of the door at t (0..1), in px: it opens to the circle, breathes, then
 *  rushes past the corners of the screen. */
function radius(t: number, full: number): number {
  const open = out(clamp(t / 0.2)) * CIRCLE;
  const breathe = clamp((t - 0.14) / 0.3) * CIRCLE * 0.3;
  const go = clamp((t - 0.3) / 0.7);
  return open + breathe + Math.pow(go, 2.7) * (full - CIRCLE * 1.3);
}

function paint(canvas: HTMLCanvasElement, colour: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const c = SIZE / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.7, `${colour}00`);
  g.addColorStop(0.84, `${colour}3a`);
  g.addColorStop(0.91, colour);
  g.addColorStop(EDGE, '#ffffff');
  g.addColorStop(0.95, colour);
  g.addColorStop(1, `${colour}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

export default function Portal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const opening = useExperience((s) => s.phase === 'burst' || s.phase === 'world');
  const reduced = useExperience((s) => s.reducedMotion);

  // Painted while nothing happens. A ring that is first drawn at the burst stops it.
  useEffect(() => {
    root.current?.querySelectorAll('canvas[data-ring]').forEach((c, i) => paint(c as HTMLCanvasElement, COLOURS[i]));
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || !opening) return;
    const hole = el.querySelector<HTMLElement>('.portal-hole')!;
    const inside = el.querySelector<HTMLElement>('.portal-in')!;
    const rings = [...el.querySelectorAll<HTMLElement>('canvas[data-ring]')];
    const done = () => {
      el.dataset.door = 'open';
    };
    if (reduced) {
      done();
      hole.animate([{ opacity: 0 }, { opacity: 1 }], 600);
      return;
    }
    el.dataset.door = 'opening';
    const full = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 30;
    el.style.setProperty('--door', `${Math.ceil(full * 2)}px`);
    el.style.setProperty('--mid', `${el.clientHeight / 2}px`);
    const t = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
    const timing: KeyframeAnimationOptions = { duration: LENGTH, easing: 'linear', fill: 'both' };
    const s = t.map((v) => Math.max(0.004, radius(v, full) / full));
    const plays = [
      hole.animate(s.map((v) => ({ transform: `scale(${v})` })), timing),
      inside.animate(s.map((v) => ({ transform: `scale(${1 / v})` })), timing),
      ...rings.map((ring, i) =>
        ring.animate(
          t.map((v) => {
            // the first ring is the edge of the door; the other two run ahead of it
            const ahead = i === 0 ? 1 : 1 + i * 0.16 + Math.pow(v, 1.6) * i * 0.75;
            const r = radius(clamp(v - i * 0.03), full) * ahead;
            const show = clamp(v / 0.07) * (i === 0 ? 1 : 0.62 - i * 0.12) * (1 - Math.pow(clamp((v - 0.55) / 0.4), 1.5));
            return { transform: `scale(${Math.max(0.01, r / ((SIZE / 2) * EDGE))})`, opacity: show };
          }),
          timing,
        ),
      ),
    ];
    let alive = true;
    void Promise.all(plays.map((p) => p.finished)).then(() => {
      if (!alive) return;
      done();
      plays.forEach((p) => p.cancel());
    }, () => undefined);
    return () => {
      alive = false;
      plays.forEach((p) => p.cancel());
      done();
    };
  }, [opening, reduced]);

  return (
    <div ref={root} className="portal-door" data-door="shut" aria-hidden="true">
      <div className="portal-hole">
        <div className="portal-in">{children}</div>
      </div>
      {COLOURS.map((c) => (
        <canvas key={c} data-ring width={SIZE} height={SIZE} />
      ))}
    </div>
  );
}
