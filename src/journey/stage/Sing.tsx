import { useEffect, useRef, useState } from 'react';
import { audio } from '@/audio/AudioEngine';
import { isTouch } from '@/lib/env';
import { setNight } from '../night';
import { follow } from '../follow';
import { stageLoop } from './loop';

// The guitar and singing reels. Six strings cross the whole screen and cut each
// picture into bands; the bands fly in from both sides and every band plucks the
// string it passes. A finger or a mouse that crosses a string plays it.
//
// With a mouse the scroll tells the story. On a touch screen a finger that plays the
// strings also moves up and down, so there the page holds still: one swipe is one
// reel, and only a swipe up on the last reel, or down on the first, scrolls on.

const REELS = [
  { href: 'https://www.instagram.com/reel/DUdT5r1kp9N/', img: '/assets/sing-blue.webp', pos: '46% 50%', from: 0 },
  { href: 'https://www.instagram.com/reel/DSPxuoskiJu/', img: '/assets/sing-room.webp', pos: '44% 50%', from: 0.33 },
  { href: 'https://www.instagram.com/reel/CwnemWAyueR/', img: '/assets/sing-mic.webp', pos: '62% 50%', from: 0.66 },
];
const ARRIVE = 0.25; // the part of the story one picture needs to come together

// Where the strings stand in the height of a picture. His face is above them.
const STRINGS = [0.5, 0.544, 0.588, 0.632, 0.676, 0.72];
const EDGES = [0, ...STRINGS, 1];
const HUES = ['#5de5e0', '#8b7bf7', '#ff5db1', '#ff8a5b', '#37d29b', '#7c9bff'];
// One chord for each picture, thin string first, so that every strum is in tune.
const CHORDS = [
  [329.63, 246.94, 196.0, 164.81, 123.47, 82.41], // E minor
  [329.63, 261.63, 196.0, 164.81, 130.81, 98.0], // C
  [392.0, 246.94, 196.0, 146.83, 123.47, 98.0], // G
];

const LAST = REELS.length - 1;
const SWIPE = 42; // px of finger that turn to the next reel

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const out = (v: number) => 1 - Math.pow(1 - clamp(v), 3);

export default function Sing({ still, head, children }: { still: boolean; head: React.ReactNode; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    const stage = el.querySelector<HTMLElement>('.sing-stage')!;
    const canvas = el.querySelector('canvas')!;
    const ctx = canvas.getContext('2d')!;
    const cards = [...el.querySelectorAll<HTMLElement>('.sing-card')].map((node) => ({ node, hit: node.querySelector<HTMLElement>('.sing-hit')!, bands: [...node.querySelectorAll<HTMLElement>('.sing-band')], q: EDGES.slice(1).map(() => 0) }));
    const touch = isTouch();
    const wave = STRINGS.map(() => ({ a: 0, at: 0.5, t: 0, last: 0 }));
    let chord = 0;
    let shown = 0;
    let W = 0;
    let y0 = 0; // the canvas, in the stage
    let cardTop = 0;
    let cardH = 0;
    let quiet = false;
    let seen = false;
    let reel = 0; // touch: the reel on show
    let entered = false;
    let touching = false;
    let rest = 0; // seconds without a finger and without movement
    let lastTop = 0;

    const pluck = (i: number, at: number, power: number, now = performance.now()) => {
      const s = wave[i];
      if (now - s.last < 70) return;
      s.last = now;
      s.a = Math.min(1, s.a * 0.4 + power);
      s.at = Math.max(0.08, Math.min(0.92, at));
      s.t = 0;
      if (seen) audio.pluck(CHORDS[chord][i], power);
    };

    const measure = (w: number) => {
      W = w;
      const c = cards[0].node;
      cardTop = c.offsetTop;
      cardH = c.offsetHeight;
      const gap = (STRINGS[1] - STRINGS[0]) * cardH;
      y0 = cardTop + STRINGS[0] * cardH - gap * 1.5;
      const h = (STRINGS[5] - STRINGS[0]) * cardH + gap * 3;
      const dpr = Math.min(touch ? 1.5 : 2, window.devicePixelRatio || 1);
      canvas.style.transform = `translate3d(0,${y0}px,0)`;
      canvas.style.height = `${h}px`;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      quiet = false;
    };
    const stringY = (i: number) => cardTop + STRINGS[i] * cardH;

    const paint = (dt: number) => {
      const loud = wave.some((s) => s.a > 0.004);
      if (!loud && quiet) return;
      quiet = !loud;
      const h = canvas.height;
      ctx.clearRect(0, 0, W, h);
      const room = (STRINGS[1] - STRINGS[0]) * cardH * 0.62;
      for (let i = 0; i < 6; i++) {
        const s = wave[i];
        s.t += dt;
        s.a = s.a > 0.004 ? s.a * Math.exp(-dt * (1.5 + (5 - i) * 0.14)) : 0;
        const y = stringY(i) - y0;
        const swing = Math.cos(s.t * (46 - i * 3)) * s.a * room;
        const ripple = Math.cos(s.t * (71 - i * 4)) * s.a * room * 0.34;
        ctx.beginPath();
        if (!s.a) {
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
        } else {
          // right after the pluck the bend is where the finger was; then the whole string swings
          const local = Math.exp(-s.t * 7);
          for (let x = 0; x <= W + 7; x += 8) {
            const k = Math.min(1, x / W);
            const bend = k < s.at ? k / s.at : (1 - k) / (1 - s.at);
            const full = Math.sin(k * Math.PI);
            const yy = y + swing * (bend * local + full * (1 - local)) + ripple * Math.sin(k * Math.PI * 3);
            if (x === 0) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
          }
        }
        ctx.strokeStyle = HUES[i];
        ctx.globalAlpha = 0.16 + s.a * 0.16;
        ctx.lineWidth = 9 + s.a * 12;
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.5 + i * 0.35;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const stop = stageLoop(
      el,
      stage,
      ({ p, top, bottom, H, dt, now }) => {
        seen = top < H * 0.35 && bottom > H * 0.6;
        setNight('sing', top < H * 0.5 && bottom > H * 0.5);
        if (touch) {
          // out of sight: ready for a visitor from above, or from below
          if (top > H) {
            reel = 0;
            entered = false;
          } else if (bottom < 0) reel = LAST;
          if (top < H * 0.45) entered = true;
          // left a little out of place by a small swipe: it slides back
          rest = touching || Math.abs(top - lastTop) > 0.5 ? 0 : rest + dt;
          lastTop = top;
          const gap = top > 0 ? top : Math.min(0, bottom - H);
          if (rest > 0.14 && Math.abs(gap) > 2 && Math.abs(gap) < H * 0.14) {
            rest = -1;
            window.scrollTo({ top: window.scrollY + gap, behavior: 'smooth' });
          }
          shown = follow(shown, entered ? REELS[reel].from + ARRIVE : 0, dt * 1000, 0.8, 9);
        } else shown = follow(shown, p, dt * 1000, 0.26, 0.75);
        let on = 0;
        cards.forEach((c, n) => {
          const u = (shown - REELS[n].from) / ARRIVE;
          if (u > 0.5) on = n;
          c.bands.forEach((band, b) => {
            const q = out(u * 1.5 - b * 0.075);
            const was = c.q[b];
            if (q === was) return;
            c.q[b] = q;
            band.style.transform = `translate3d(${((b % 2 ? 1 : -1) * (1 - q) * 101).toFixed(2)}vw,0,0)`;
            band.style.visibility = q <= 0 ? 'hidden' : 'visible';
            if (b < 6 && was < 0.8 !== q < 0.8) pluck(b, b % 2 ? 0.7 : 0.3, 0.55, now);
          });
          c.hit.dataset.on = String(u > 0.62);
        });
        if (touch) on = reel; // the button belongs to the reel that comes, at once
        if (on !== chord) {
          chord = on;
          setActive(on);
        }
        paint(dt);
      },
      measure,
    );

    // A finger that scrolls also crosses the strings, and plays them.
    let px = 0;
    let py = -1;
    const cross = (cx: number, cy: number) => {
      const y = cy - stage.getBoundingClientRect().top;
      if (py >= 0 && Math.abs(y - py) < 220) {
        for (let i = 0; i < 6; i++) {
          const s = stringY(i);
          if ((py < s && y >= s) || (py > s && y <= s)) pluck(i, cx / W, Math.min(0.95, 0.4 + Math.hypot(cx - px, y - py) / 60));
        }
      }
      px = cx;
      py = y;
    };
    const start = (cx: number, cy: number) => {
      px = cx;
      py = cy - stage.getBoundingClientRect().top;
      for (let i = 0; i < 6; i++) if (Math.abs(stringY(i) - py) < 12) pluck(i, cx / W, 0.8);
    };
    const onMouse = (e: PointerEvent) => e.pointerType === 'mouse' && cross(e.clientX, e.clientY);
    const onLeave = () => (py = -1);

    // Touch: who gets this swipe, the reels or the page? Settled on its first move.
    let swipe: 'new' | 'reels' | 'page' = 'page';
    let sx = 0;
    let sy = 0;
    let at = 0;
    let turned = false;
    const turn = (by: number) => {
      turned = true;
      reel = Math.max(0, Math.min(LAST, reel + by));
    };
    /** True when the stage fills the screen. The page is then put where this reel
     *  belongs (nothing moves on the screen), so that the way out is always short. */
    const docked = () => {
      const r = el.getBoundingClientRect();
      const H = stage.clientHeight;
      if (r.top > 2 || r.bottom < H - 2) return false;
      const by = r.top + ((r.height - H) * reel) / LAST;
      if (Math.abs(by) > 1) window.scrollTo({ top: window.scrollY + by, behavior: 'instant' });
      return true;
    };
    const onStart = (e: TouchEvent) => {
      const f = e.touches[0];
      start(f.clientX, f.clientY);
      sx = f.clientX;
      sy = f.clientY;
      at = e.timeStamp;
      turned = false;
      touching = true;
      swipe = e.touches.length === 1 && docked() ? 'new' : 'page';
    };
    const onTouch = (e: TouchEvent) => {
      const f = e.touches[0];
      cross(f.clientX, f.clientY);
      const dy = f.clientY - sy;
      if (swipe === 'new') {
        const dx = Math.abs(f.clientX - sx);
        if (Math.max(dx, Math.abs(dy)) < 5) return;
        const leaves = dy < 0 ? reel === LAST : reel === 0;
        swipe = leaves && Math.abs(dy) >= dx ? 'page' : 'reels';
      }
      if (swipe !== 'reels') return;
      if (e.cancelable) e.preventDefault();
      if (!turned && Math.abs(dy) > SWIPE) turn(dy < 0 ? 1 : -1);
    };
    const onEnd = (e: TouchEvent) => {
      // a short, quick flick counts too
      const dy = (e.changedTouches[0]?.clientY ?? sy) - sy;
      if (swipe === 'reels' && !turned && Math.abs(dy) > 16 && e.timeStamp - at < 350) turn(dy < 0 ? 1 : -1);
      swipe = 'page';
      touching = e.touches.length > 0;
    };
    const onFocus = (e: FocusEvent) => {
      const n = cards.findIndex((c) => c.hit === e.target);
      if (touch && n >= 0 && cards[n].hit.matches(':focus-visible')) reel = n;
    };
    stage.addEventListener('pointermove', onMouse);
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('touchstart', onStart, { passive: true });
    stage.addEventListener('touchmove', onTouch, { passive: false });
    stage.addEventListener('touchend', onEnd, { passive: true });
    stage.addEventListener('touchcancel', onEnd, { passive: true });
    stage.addEventListener('focusin', onFocus);
    return () => {
      stop();
      setNight('sing', false);
      stage.removeEventListener('pointermove', onMouse);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('touchstart', onStart);
      stage.removeEventListener('touchmove', onTouch);
      stage.removeEventListener('touchend', onEnd);
      stage.removeEventListener('touchcancel', onEnd);
      stage.removeEventListener('focusin', onFocus);
    };
  }, [still]);

  return (
    <div ref={root} className={`bleed night-scene sing${still ? ' is-still' : ''}`}>
      <div className="night-stage sing-stage">
        <div className="sing-cards">
          {REELS.map((r, n) => (
            <div key={r.href} className="sing-card">
              {still ? (
                <img className="sing-whole" src={r.img} alt="" loading="lazy" />
              ) : (
                EDGES.slice(1).map((end, b) => {
                  const from = EDGES[b];
                  const h = end - from;
                  return (
                    <div key={b} className="sing-band" style={{ top: `${from * 100}%`, height: `calc(${h * 100}% + 1px)`, visibility: 'hidden' }}>
                      <img src={r.img} alt="" loading="lazy" decoding="async" draggable={false} style={{ top: `${(-from / h) * 100}%`, height: `${100 / h}%`, objectPosition: r.pos }} />
                    </div>
                  );
                })
              )}
              <a className="sing-hit" href={r.href} target="_blank" rel="noreferrer" aria-label={`Watch guitar cover ${n + 1} of ${REELS.length} on Instagram`}>
                <em className="reel-play">Watch</em>
              </a>
            </div>
          ))}
        </div>
        <i className="sing-scrim" />
        {!still && <canvas aria-hidden="true" />}
        <div className="sing-head">{head}</div>
        <div className="sing-dots" aria-hidden="true">
          {REELS.map((r, n) => (
            <i key={r.href} data-on={n === active} />
          ))}
        </div>
        <div className="night-foot">
          <a className="link-pill is-full sing-watch" href={REELS[active].href} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
            Watch
          </a>
          {children}
        </div>
      </div>
    </div>
  );
}
