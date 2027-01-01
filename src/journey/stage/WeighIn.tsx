import { useEffect, useRef } from 'react';
import { audio } from '@/audio/AudioEngine';
import { isTouch } from '@/lib/env';
import { setNight } from '../night';
import { follow } from '../follow';

// The weigh-in: 2,691,645 kg shown as ONE thing, a Moon rocket full of fuel.
// A loaded barbell goes up in reps, and lights up the rocket on its launch pad. When it is
// full the engines start, and the total carries on while it lifts off.
// Scroll drives the story; only transform and opacity change, so it stays smooth.

export const TOTAL_KG = 2_691_645; // Hevy · hevy.com/user/aucksy · given by Aakash, 1 Jan 2027
/** NASA, SLS Block 1 on the pad with all its fuel: 5.75 million pounds. */
export const ROCKET_KG = 2_608_000;
const OVER_T = Math.round((TOTAL_KG - ROCKET_KG) / 1000);

const PAD = '/assets/moon-pad.webp';
const IGNITION = '/assets/moon-ignition.webp'; // lined up with PAD, pixel for pixel
const LIFTOFF = '/assets/moon-liftoff.webp';

// Where things are inside the pictures, as parts of their size.
const PAD_RATIO = 1362 / 1536;
const PAD_X = 0.56; // the rocket's centre line
const PAD_NOSE = 0.1;
const PAD_BASE = 0.835;
const UP_RATIO = 1920 / 3640;
const UP_X = 0.617;
const UP_NOSE = 0.288;

// The story on the 0..1 scroll.
const FULL = 0.42; // the rocket is full
const REPS = 5; // the barbell pushes the level up in this many lifts
const IGNITE = 0.45;
const LIFT = 0.58; // the cut to the lift-off, under the flash
const TOP = 0.84; // the camera has caught up with the rocket

const BLEED = 14; // the night is this much bigger than the screen on each side, room to shake

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fmt = (n: number) => Math.round(n).toLocaleString();

/** A soft spark, painted once. */
function sparkSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  if (x) {
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,246,220,1)');
    g.addColorStop(0.25, 'rgba(255,190,96,0.85)');
    g.addColorStop(1, 'rgba(255,110,30,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
  }
  return c;
}

export default function WeighIn({ header }: { header: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const part = <T extends HTMLElement>(name: string) => el.querySelector<T>(`[data-part='${name}']`)!;
    const stage = part('stage');
    const night = part('night');
    const ground = part('ground');
    const pad = part('pad');
    const fill = part('fill');
    const fillIn = part('fill-in');
    const line = part('line');
    const ignition = part('ignition');
    const up = part<HTMLImageElement>('up');
    const flash = part('flash');
    const copy = part('copy');
    const kg = part('kg');
    const count = part('count');
    const scale = part('scale');
    const end = part('end');
    const canvas = part<HTMLCanvasElement>('sparks');
    const ctx = canvas.getContext('2d');
    const sprite = sparkSprite();

    let W = 0;
    let H = 0;
    let padH = 0;
    let upW = 0;
    let upH = 0;
    let upX = 0;
    let upFrom = 0;
    let upTo = 0;
    let last = -1;
    let shown = 0; // the place in the story that is painted
    let painted = -1;
    const touch = isTouch();
    let raf = 0;
    let near = false;
    let loaded = false;
    let rumbling = 0;
    let hold = 0; // keeps the night on the whole screen while the stage moves in and out

    const resize = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      const wide = W > H * 1.05;
      stage.dataset.wide = String(wide);
      // the rocket on the pad: right of the words, or under them on a tall screen
      padH = wide ? H * 1.06 : H * 0.72;
      const padW = padH * PAD_RATIO;
      pad.style.width = `${padW}px`;
      pad.style.height = `${padH}px`;
      pad.style.left = `${(wide ? W * 0.68 : W * 0.5) - padW * PAD_X}px`;
      pad.style.top = `${wide ? H * -0.03 : H * 0.18}px`;
      // the lift-off fills the whole screen
      upW = Math.max(W + BLEED * 2, H * 0.98);
      upH = upW / UP_RATIO;
      up.style.width = `${upW}px`;
      up.style.height = `${upH}px`;
      upX = wide ? 0 : clamp(W * 0.52 - upW * UP_X, W + BLEED * 2 - upW, 0);
      upFrom = H + BLEED * 2 - upH;
      upTo = Math.min(0, H * (wide ? 0.11 : 0.42) - upH * UP_NOSE);
      canvas.width = Math.round(W / 1.5);
      canvas.height = Math.round(H / 1.5);
      last = -1;
    };

    // Sparks: born at the fire, carried up by the heat.
    const N = window.matchMedia('(pointer: coarse)').matches ? 26 : 56;
    const sparks = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.16 + Math.random() * 0.5, s: 2 + Math.random() * 7, w: i * 1.7 }));
    let sparksOn = false;
    const paintSparks = (power: number, dt: number, now: number) => {
      if (!ctx) return;
      if (power <= 0.01) {
        if (sparksOn) ctx.clearRect(0, 0, canvas.width, canvas.height);
        sparksOn = false;
        return;
      }
      sparksOn = true;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const p of sparks) {
        p.y -= p.v * dt;
        if (p.y < -0.05) {
          p.y = 1.02;
          p.x = Math.random();
        }
        ctx.globalAlpha = power * clamp(p.y * 1.5) * (0.5 + 0.5 * Math.sin(now / 130 + p.w * 5));
        ctx.drawImage(sprite, (p.x + Math.sin(now / 900 + p.w) * 0.02) * w, p.y * h, p.s, p.s);
      }
      ctx.globalAlpha = 1;
    };

    const text = (node: HTMLElement, s: string) => {
      if (node.textContent !== s) node.textContent = s;
    };
    const show = (node: HTMLElement, o: number) => {
      node.style.opacity = o.toFixed(3);
      node.style.visibility = o < 0.004 ? 'hidden' : 'visible';
    };

    const paint = (p: number, top: number, bottom: number) => {
      // Night falls as the stage arrives and lifts as it leaves.
      const dark = Math.min(smooth(1 - top / (H * 0.6)), smooth((bottom - H * 0.66) / (H * 0.34)));
      hold = top > 0 ? -Math.min(top, H) : Math.min(H, Math.max(0, H - bottom));
      night.style.opacity = dark.toFixed(3);
      setNight('rocket', dark > 0.5);

      // five reps: push, hold, push
      const x = clamp(p / FULL) * REPS;
      const f = (Math.min(REPS - 1, Math.floor(x)) + smooth((x - Math.min(REPS - 1, Math.floor(x))) * 1.15)) / REPS;
      const y = mix(PAD_BASE, PAD_NOSE - 0.01, f) * padH;
      // a window that opens upwards, with the picture held still inside it
      fill.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      fillIn.style.transform = `translate3d(0,${(-y).toFixed(1)}px,0)`;
      line.style.transform = `translate3d(0,${Math.min(y, padH * 0.77).toFixed(1)}px,0)`; // clear of the words below
      show(line, 1 - smooth((p - FULL + 0.01) / 0.03));
      show(ignition, smooth((p - IGNITE) / 0.05));
      show(ground, p < LIFT ? 1 : 0);
      const blaze = p < LIFT ? smooth((p - LIFT + 0.05) / 0.05) : 1 - smooth((p - LIFT) / 0.08);
      show(flash, blaze * 0.94);
      copy.style.opacity = (dark * (1 - smooth(blaze * 1.6))).toFixed(3);

      const climb = smooth((p - LIFT) / (TOP - LIFT));
      const rest = clamp((p - TOP) / (1 - TOP)) * H * 0.02;
      up.style.transform = `translate3d(${upX.toFixed(1)}px,${(mix(upFrom, upTo, climb) - rest).toFixed(1)}px,0)`;

      const kilos = p < FULL ? ROCKET_KG * f : mix(ROCKET_KG, TOTAL_KG, smooth((p - LIFT) / (TOP - LIFT - 0.04)));
      text(kg, fmt(kilos));
      text(count, `${Math.round(Math.min(1, f) * 100)}%`);
      show(scale, 1 - smooth((p - LIFT + 0.04) / 0.04));
      const e = smooth((p - TOP + 0.08) / 0.1);
      show(end, e);
      end.style.transform = `translate3d(0,${((1 - e) * 26).toFixed(1)}px,0)`;
    };

    const load = () => {
      if (loaded) return;
      loaded = true;
      el.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((img) => {
        img.src = img.dataset.src ?? '';
      });
    };

    let then = 0;
    const tick = (now: number) => {
      raf = near ? requestAnimationFrame(tick) : 0;
      const ms = now - then;
      const dt = Math.min(0.05, ms / 1000);
      then = now;
      const r = el.getBoundingClientRect();
      const goal = clamp(-r.top / Math.max(1, r.height - H));
      shown = touch ? follow(shown, goal, ms, 0.2, 0.7) : goal;
      const p = shown;
      if (r.top !== last || p !== painted) {
        last = r.top;
        painted = p;
        paint(p, r.top, r.bottom);
      }
      // The engines: shake, sparks and a low rumble, alive even when you stop.
      const seen = r.top < H * 0.5 && r.bottom > H * 0.4;
      const thrust = !seen ? 0 : p < LIFT ? smooth((p - IGNITE) / 0.1) * 0.55 : mix(1, 0.3, smooth((p - LIFT) / (1 - LIFT)));
      const a = thrust * (p < LIFT ? 7 : 6) * (1 - 0.8 * smooth((p - LIFT) / 0.25));
      night.style.transform = `translate3d(${(Math.sin(now / 23) * a + Math.sin(now / 11.3) * a * 0.5).toFixed(2)}px,${(hold + Math.cos(now / 19) * a).toFixed(2)}px,0)`;
      paintSparks(thrust, dt, now);
      if (Math.abs(thrust - rumbling) > 0.02 || (thrust === 0 && rumbling !== 0)) {
        rumbling = thrust;
        audio.rumble(thrust);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near) {
          load();
          if (!raf) raf = requestAnimationFrame(tick);
        } else if (rumbling) {
          rumbling = 0;
          audio.rumble(0);
        }
      },
      { rootMargin: '120% 0px' },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      setNight('rocket', false);
      audio.rumble(0);
    };
  }, []);

  return (
    <div ref={root} className="bleed weigh">
      <div className="weigh-stage" data-part="stage" aria-hidden="true">
        <div className="weigh-night" data-part="night">
          <img className="weigh-up" data-part="up" data-src={LIFTOFF} alt="" decoding="async" draggable={false} />
          <div className="weigh-ground" data-part="ground">
            <div className="weigh-pad" data-part="pad">
              <img data-src={PAD} alt="" decoding="async" draggable={false} />
              <i className="weigh-dim" />
              <div className="weigh-fill" data-part="fill">
                <div data-part="fill-in">
                  <img data-src={PAD} alt="" decoding="async" draggable={false} />
                </div>
              </div>
              <div className="weigh-line" data-part="line">
                <img data-src="/assets/bar-full.webp" alt="" draggable={false} />
              </div>
              <img data-part="ignition" data-src={IGNITION} alt="" decoding="async" draggable={false} />
            </div>
          </div>
          <i className="weigh-scrim" />
          <canvas data-part="sparks" />
          <i className="weigh-flash" data-part="flash" />
        </div>
        <div className="weigh-copy" data-part="copy">
          <div className="weigh-head">
            {header}
            <div className="weigh-kg">
              <span data-part="kg">0</span>
              <small>kg</small>
            </div>
          </div>
          <div className="weigh-cap">
            <div data-part="scale">
              <p className="weigh-count">
                <span data-part="count">0%</span> of a Moon rocket lifted
              </p>
              <p className="weigh-note">With its fuel, it weighs {fmt(ROCKET_KG / 1000)} tonnes.</p>
            </div>
            <div data-part="end">
              <p className="weigh-end">In the gym, I have lifted a Moon rocket.</p>
              <p className="weigh-note">And {OVER_T} tonnes more.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The same facts as plain text: screen readers always, and everyone who asked
 *  their device for less motion. */
export function WeighList({ reduced }: { reduced: boolean }) {
  return (
    <div className={reduced ? 'weigh-list' : 'sr-only'}>
      <p className="weigh-kg">
        {fmt(TOTAL_KG)} <small>kg</small>
      </p>
      <p className="weigh-end">I have lifted a Moon rocket.</p>
      <p>
        NASA&rsquo;s new Moon rocket, full of fuel, weighs {fmt(ROCKET_KG / 1000)} tonnes. I have lifted that since 2022, and {OVER_T} tonnes more.
      </p>
      {reduced && <img src={IGNITION} alt="The Moon rocket on its launch pad at night, with the engines starting" loading="lazy" />}
    </div>
  );
}
