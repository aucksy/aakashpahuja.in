import { useEffect, useRef, useState } from 'react';
import { useExperience } from '@/store/useExperience';
import { worldVideoUrl, preloadedSrc, requestPreload } from '@/lib/videoPreload';
import { useIsMobile } from '@/lib/useIsMobile';
import { CHAPTERS } from './chapters';

/**
 * The living world behind the glass (§ user spec #2/#4):
 *   dark  — a cinematic drive down a curving neon road through a sci-fi city
 *   light — a sandy palm-lined pathway easing toward a sunrise beach
 * Sits BEHIND the WebGL glass canvas. A dimming scrim over pre-softened footage
 * (see videoPreload) keeps typography readable while the world glows through. Looping is crossfaded
 * between two stacked <video> elements so the wrap is invisible.
 */

const XFADE = 0.9; // seconds of crossfade at the loop point

function CrossfadeLoop({ src }: { src: string }) {
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(0);
  const switching = useRef(false);

  useEffect(() => {
    switching.current = false;
    setActive(0);
    const va = a.current;
    if (va) {
      va.currentTime = 0;
      void va.play().catch(() => {});
    }
  }, [src]);

  const onTime = (idx: number) => () => {
    const cur = idx === 0 ? a.current : b.current;
    const nxt = idx === 0 ? b.current : a.current;
    if (!cur || !nxt || active !== idx || switching.current) return;
    if (cur.duration && cur.duration - cur.currentTime < XFADE) {
      switching.current = true;
      nxt.currentTime = 0;
      void nxt.play().catch(() => {});
      setActive(idx === 0 ? 1 : 0);
      window.setTimeout(() => {
        cur.pause();
        switching.current = false;
      }, XFADE * 1000 + 80);
    }
  };

  const style = (on: boolean): React.CSSProperties => ({
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: on ? 1 : 0,
    transition: `opacity ${XFADE}s ease`,
  });

  return (
    <>
      <video ref={a} src={src} muted playsInline autoPlay preload="auto" onTimeUpdate={onTime(0)} style={style(active === 0)} />
      <video ref={b} src={src} muted playsInline preload="auto" onTimeUpdate={onTime(1)} style={style(active === 1)} />
    </>
  );
}

/** One chapter's light: two soft glows painted once into a tiny canvas that the
 *  page stretches over the screen. As CSS gradients they made the GPU stop for
 *  ~0.4 s on a first visit, at the very moment the world opens. */
function Tint({ accent, theme, on }: { accent: string; theme: string; on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // one frame later, so the theme's colours are in place
    const id = requestAnimationFrame(() => {
      const el = ref.current;
      // CPU canvas on purpose: painting it must not touch the GPU
      const ctx = el?.getContext('2d', { willReadFrequently: true });
      if (!el || !ctx) return;
      const rgb = (getComputedStyle(el).color.match(/[\d.]+/g) ?? ['255', '255', '255']).slice(0, 3).join(',');
      const { width: w, height: h } = el;
      ctx.clearRect(0, 0, w, h);
      for (const [x, y, rx, ry, a] of [
        [0.88, 0.12, 0.5, 0.43, 0.34],
        [0.06, 0.92, 0.43, 0.4, 0.22],
      ]) {
        ctx.save();
        ctx.translate(x * w, y * h);
        ctx.scale(rx * w, ry * h);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
    });
    return () => cancelAnimationFrame(id);
  }, [accent, theme]);
  return <canvas ref={ref} width={160} height={90} className="world-tint" data-on={on} style={{ color: accent }} />;
}

export default function WorldBackdrop() {
  const phase = useExperience((s) => s.phase);
  const theme = useExperience((s) => s.theme);
  const isMobile = useIsMobile();
  const show = phase === 'burst' || phase === 'world';

  // Theme toggled mid-journey → fetch the other world in the background.
  // Desktop during LOADING defers until the count-in lands (same reason as
  // EnterControls — keep the gather window clear); burst/world and phones
  // fetch immediately, exactly as before.
  useEffect(() => {
    if (phase !== 'overture') requestPreload(worldVideoUrl(theme), !isMobile && phase === 'loading');
  }, [phase, theme, isMobile]);

  const active = useExperience((s) => s.activeChapter);

  if (!show) return null;
  const src = preloadedSrc(worldVideoUrl(theme));
  const light = theme === 'light';

  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden', background: light ? '#f2d7bf' : '#05060b' }}>
      <div className="world-footage" data-open={phase === 'world'}>
        <CrossfadeLoop key={src} src={src} />
      </div>
      {/* the scrim — dims so type stays comfortably readable (§ #6) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: light
            ? 'linear-gradient(rgba(255,247,238,0.34), rgba(255,247,238,0.14) 40%, rgba(255,247,238,0.55))'
            : 'linear-gradient(rgba(4,5,10,0.74), rgba(4,5,10,0.6) 40%, rgba(4,5,10,0.87))',
          transition: 'background 1.2s ease',
        }}
      />
      {/* each chapter lights the world in its own colour (opacity only) */}
      {CHAPTERS.map((c) => (
        <Tint key={c.id} accent={c.accent} theme={theme} on={phase === 'world' && active === c.id} />
      ))}
    </div>
  );
}
