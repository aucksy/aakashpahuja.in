import { useEffect, useRef } from 'react';
import { audio } from '@/audio/AudioEngine';
import { isTouch } from '@/lib/env';
import { setNight } from '../night';
import { stageLoop } from './loop';

// The workout reels: two tall pictures that fall like loaded bars. The scroll only
// lets go of them; the fall, the bounce and the shake run on real time, so they
// feel heavy at any scroll speed.

const REELS = [
  { href: 'https://www.instagram.com/reel/ComBPwdgzXx/', img: '/assets/lift-curl.webp', at: 0.06, tilt: -5 },
  { href: 'https://www.instagram.com/reel/CpjoO7jomOk/', img: '/assets/lift-press.webp', at: 0.4, tilt: 4 },
];
const ABOVE = -1.4; // out of sight, in heights of the stage
const GRAVITY = 15;
const DUST = 26; // specks for each landing

export default function Lift({ still, children }: { still: boolean; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    const stage = el.querySelector<HTMLElement>('.lift-stage')!;
    const shaker = el.querySelector<HTMLElement>('.lift-shake')!;
    const word = el.querySelector<HTMLElement>('.lift-word')!;
    const flash = el.querySelector<HTMLElement>('.lift-flash')!;
    const canvas = el.querySelector('canvas')!;
    const ctx = canvas.getContext('2d');
    const cards = [...el.querySelectorAll<HTMLElement>('.lift-card')].map((node, i) => ({ node, ...REELS[i], y: ABOVE, v: 0, hit: false, rest: false }));
    const force = isTouch() ? 9 : 13; // px of shake
    const dust: { x: number; y: number; vx: number; vy: number; life: number; s: number }[] = [];
    let energy = 0;
    let dusty = false;

    const land = (card: (typeof cards)[number], speed: number) => {
      energy = 1;
      audio.thud(Math.min(1, speed / 6));
      const s = stage.getBoundingClientRect();
      const c = card.node.getBoundingClientRect();
      const k = canvas.width / s.width;
      for (let i = 0; i < DUST; i++) {
        const side = i % 2 ? 1 : -1;
        dust.push({
          x: (c.left - s.left + c.width * (0.5 + side * Math.random() * 0.5)) * k,
          y: (c.bottom - s.top - 8) * k,
          vx: side * (40 + Math.random() * 260) * k,
          vy: -(30 + Math.random() * 190) * k,
          life: 1,
          s: 1 + Math.random() * 2.4,
        });
      }
    };

    const paintDust = (dt: number) => {
      if (!ctx || (!dust.length && !dusty)) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dusty = dust.length > 0;
      ctx.fillStyle = '#ffc9a8';
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.life -= dt * 1.25;
        if (d.life <= 0) {
          dust.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 1 - dt * 2.2;
        d.vy += 190 * dt;
        ctx.globalAlpha = d.life * 0.8;
        ctx.fillRect(d.x, d.y, d.s, d.s);
      }
      ctx.globalAlpha = 1;
    };

    const stop = stageLoop(
      el,
      stage,
      ({ p, top, bottom, H, dt, now }) => {
        setNight('lift', top < H * 0.5 && bottom > H * 0.5);
        for (const c of cards) {
          const down = (top <= H * 0.1 && p >= c.at) || p > c.at || c.node.matches(':focus-visible');
          if (down && !c.rest) {
            c.v += GRAVITY * dt;
            c.y += c.v * dt;
            if (c.y >= 0) {
              c.y = 0;
              if (!c.hit) land(c, c.v);
              c.hit = true;
              c.v *= -0.2;
              if (Math.abs(c.v) < 0.35) {
                c.v = 0;
                c.rest = true;
              }
            }
          } else if (!down && c.y > ABOVE) {
            // scrolled back: it is lifted out again
            c.y = Math.max(ABOVE, c.y + (ABOVE - 0.1 - c.y) * Math.min(1, dt * 5));
            c.v = 0;
            c.hit = false;
            c.rest = false;
          }
          c.node.style.transform = `translate3d(0,${(c.y * H).toFixed(1)}px,0) rotate(${(c.tilt + c.y * c.tilt * 2.4).toFixed(2)}deg)`;
        }
        energy *= Math.exp(-dt * 6.5);
        if (energy < 0.004) energy = 0;
        const a = energy * force;
        shaker.style.transform = `translate3d(${(Math.sin(now / 17) * a * 0.5).toFixed(2)}px,${(Math.cos(now / 21) * a).toFixed(2)}px,0)`;
        word.style.transform = `translate3d(${((0.5 - p) * 7).toFixed(2)}%,${(-energy * 22).toFixed(1)}px,0) scale(${(1 + energy * 0.05).toFixed(4)})`;
        flash.style.opacity = (0.34 + energy * 0.66).toFixed(3);
        paintDust(dt);
      },
      (W, H) => {
        canvas.width = Math.round(W / 1.5);
        canvas.height = Math.round(H / 1.5);
      },
    );
    return () => {
      stop();
      setNight('lift', false);
    };
  }, [still]);

  return (
    <div ref={root} className={`bleed night-scene lift${still ? ' is-still' : ''}`}>
      <div className="night-stage lift-stage">
        <i className="lift-flash" />
        <div className="lift-shake">
          <b className="lift-word" aria-hidden="true">LIFT</b>
          <canvas aria-hidden="true" />
          {REELS.map((r, i) => (
            <a key={r.href} className="lift-card" href={r.href} target="_blank" rel="noreferrer" aria-label={`Watch workout reel ${i + 1} of ${REELS.length} on Instagram`} style={still ? { transform: `rotate(${r.tilt}deg)` } : undefined}>
              <span>
                <img src={r.img} alt="" loading="lazy" decoding="async" draggable={false} />
                <em className="reel-play">Watch</em>
              </span>
            </a>
          ))}
        </div>
        <div className="night-foot">{children}</div>
      </div>
    </div>
  );
}
