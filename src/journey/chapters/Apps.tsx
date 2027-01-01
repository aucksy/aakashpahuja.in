import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useInView, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import Chapter from '../Chapter';
import { Reveal } from '../ui';
import { useStacked } from '@/lib/useStacked';
import { useExperience } from '@/store/useExperience';
import { APPS, type AppEntry } from '../apps';
import DialedWall, { FIRST_FACE, WALL_COLS, WALL_ROWS, WALL_SRC } from '../stage/DialedWall';

// The app showcase. Desktop: a pinned stage — every app gets one screen of
// scroll, its devices swing in on a turntable and the whole room takes its
// colour. Phones and reduced motion: the same content, stacked.

/** The app's screens as phones on a turntable. Every screen is ONE phone that
 *  travels right -> front -> left, so no screen is ever shown twice. */
function Turntable({ app, live, near }: { app: AppEntry; live: boolean; near: boolean }) {
  const n = app.screens.length;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!live || n < 2) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % n), 2800);
    return () => window.clearInterval(id);
  }, [live, n]);
  return (
    <div className="fan" data-two={n === 2}>
      {app.screens.map((s, k) => {
        const rel = (k - i + n) % n;
        const pos = rel === 0 ? 'front' : rel === 1 ? 'right' : rel === n - 1 ? 'left' : 'back';
        return (
          <div key={s} className="device-phone" data-pos={pos}>
            <img src={s} alt="" decoding="async" loading={near ? 'eager' : 'lazy'} draggable={false} />
          </div>
        );
      })}
    </div>
  );
}

const facePlace = (i: number): CSSProperties => ({
  backgroundImage: `url(${WALL_SRC})`,
  backgroundSize: `${WALL_COLS * 100}% ${WALL_ROWS * 100}%`,
  backgroundPosition: `${((i % WALL_COLS) / (WALL_COLS - 1)) * 100}% ${(Math.floor(i / WALL_COLS) / (WALL_ROWS - 1)) * 100}%`,
});

/** Dialed: the app's moving wall on the phone. The face that stops in the middle
 *  goes to the watch, and the collection circles around it. */
function DialedStage({ app, live, near }: { app: AppEntry; live: boolean; near: boolean }) {
  const faces = app.screens;
  const [worn, setWorn] = useState<[number, number]>([FIRST_FACE, FIRST_FACE]); // [before, now]
  const onFace = useCallback((i: number) => setWorn(([, now]) => [now, i]), []);
  return (
    <div className="dialed">
      <div className="device-phone">
        <DialedWall live={live} onFace={onFace} />
      </div>
      <div className="orbit" data-live={live}>
        <div className="orbit-ring">
          {faces.map((f, n) => (
            <span key={f} style={{ '--n': n, '--of': faces.length } as CSSProperties}>
              <img src={f} alt="" decoding="async" loading={near ? 'eager' : 'lazy'} draggable={false} />
            </span>
          ))}
        </div>
        <div className="watch">
          <i className="watch-strap" />
          <i className="watch-crown" />
          <div className="watch-case">
            <i className="watch-face" style={facePlace(worn[0])} />
            <i key={worn[1]} className="watch-face is-new" style={facePlace(worn[1])} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Animates only while it can be seen. `near`: its pictures load now, before it
 *  arrives, so a phone never shows up with a black screen. */
function Device({ app, live, near }: { app: AppEntry; live: boolean; near: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const on = live && seen;
  return <div ref={ref}>{app.kind === 'watch' ? <DialedStage app={app} live={on} near={near} /> : <Turntable app={app} live={on} near={near} />}</div>;
}

function Copy({ app }: { app: AppEntry }) {
  return (
    <div className="app-copy" style={{ '--accent-app': app.accent } as CSSProperties}>
      <img className="app-icon" src={app.icon} alt="" width={64} height={64} />
      <h3>{app.name}</h3>
      <p className="app-tag">{app.tag}</p>
      <p className="app-desc">{app.desc}</p>
      {app.status && <p className="app-status">{app.status}</p>}
      {app.link && (
        <a className="app-link" href={app.link.href} target="_blank" rel="noreferrer">
          {app.link.label}
        </a>
      )}
    </div>
  );
}

/** One app on the pinned stage. `pos` is the playhead in apps (2.5 = halfway
 *  between the third and fourth). Everything is transform + opacity. */
function StageApp({ app, index, pos, tiltX, tiltY, active, near }: { app: AppEntry; index: number; pos: MotionValue<number>; tiltX: MotionValue<number>; tiltY: MotionValue<number>; active: boolean; near: boolean }) {
  const last = index === APPS.length - 1;
  const d = useTransform(pos, (v) => Math.max(index === 0 ? 0 : -1, Math.min(last ? 0 : 1, v - index)));
  // Hold still around the centre, travel only between apps.
  const k = useTransform(d, (v) => Math.sign(v) * Math.max(0, (Math.abs(v) - 0.26) / 0.74));
  const visibility = useTransform(k, (v) => (Math.abs(v) > 0.97 ? 'hidden' : 'visible'));
  const copyOpacity = useTransform(k, (v) => Math.max(0, 1 - Math.abs(v) * 2.6));
  const copyY = useTransform(k, (v) => `${-v * 34}vh`);
  const devX = useTransform(k, (v) => `${v < 0 ? -v * 42 : -v * 26}vw`);
  const devY = useTransform(k, (v) => `${Math.abs(v) * (v < 0 ? 22 : -30)}vh`);
  const devR = useTransform(k, (v) => -v * 78);
  const devS = useTransform(k, (v) => 1 - Math.abs(v) * 0.38);
  const devO = useTransform(k, (v) => Math.min(1, (1 - Math.abs(v)) * 2.4));
  const glow = useTransform(k, (v) => Math.max(0, 1 - Math.abs(v) * 1.5));
  const ry = useTransform([devR, tiltX] as MotionValue[], ([r, t]: number[]) => r + t);
  return (
    <motion.div className="stage-app" data-active={active} style={{ visibility, '--accent-app': app.accent } as never} aria-hidden={!active}>
      <motion.div className="stage-glow" style={{ opacity: glow }} />
      <motion.div className="stage-copy" style={{ opacity: copyOpacity, y: copyY }}>
        <Copy app={app} />
      </motion.div>
      <div className="stage-device">
        <motion.div style={{ x: devX, y: devY, rotateY: ry, rotateX: tiltY, scale: devS, opacity: devO, transformStyle: 'preserve-3d' }}>
          <Device app={app} live={active} near={near} />
        </motion.div>
      </div>
    </motion.div>
  );
}

function Stage() {
  const ref = useRef<HTMLDivElement>(null);
  const close = useInView(ref, { margin: '100% 0px', once: true });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const pos = useTransform(scrollYProgress, (v) => v * (APPS.length - 1));
  const [active, setActive] = useState(0);
  useMotionValueEvent(pos, 'change', (v) => setActive(Math.round(v)));

  // The devices lean toward the pointer, like objects on a table you walk around.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const tiltX = useSpring(mx, { stiffness: 60, damping: 14 });
  const tiltY = useSpring(my, { stiffness: 60, damping: 14 });

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * i) / (APPS.length - 1), behavior: 'smooth' });
  };

  return (
    <div ref={ref} className="bleed" style={{ height: `${APPS.length * 105}vh` }}>
      <div
        className="apps-stage"
        onPointerMove={(e) => {
          mx.set((e.clientX / window.innerWidth - 0.5) * 16);
          my.set((0.5 - e.clientY / window.innerHeight) * 10);
        }}
      >
        {APPS.map((a, i) => (
          <StageApp key={a.name} app={a} index={i} pos={pos} tiltX={tiltX} tiltY={tiltY} active={i === active} near={close} />
        ))}
        <nav className="apps-dock" aria-label="Apps">
          {APPS.map((a, i) => (
            <button key={a.name} type="button" onClick={() => go(i)} aria-label={`Show ${a.name}`} aria-current={i === active} style={{ '--accent-app': a.accent } as CSSProperties}>
              <img src={a.icon} alt="" width={40} height={40} />
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** Stacked version: the device turns to face you as it crosses the screen. */
function StackedApp({ app, still }: { app: AppEntry; still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: '200% 0px', once: true });
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const rotateY = useTransform(p, [0.1, 0.5, 0.9], [-34, -8, 20]);
  const y = useTransform(p, [0.1, 0.5], [70, 0]);
  return (
    <div className="stacked-app" style={{ '--accent-app': app.accent } as CSSProperties}>
      <Reveal y={40}>
        <Copy app={app} />
      </Reveal>
      <div ref={ref} className="stacked-device">
        <motion.div style={still ? undefined : { rotateY, y, transformStyle: 'preserve-3d' }}>
          <Device app={app} live={!still} near={near} />
        </motion.div>
      </div>
    </div>
  );
}

export default function Apps() {
  const stacked = useStacked();
  const reduced = useExperience((s) => s.reducedMotion);
  return (
    <Chapter id="apps" label="My Apps" pinned={!stacked && !reduced}>
      <h2 className="sr-only">Apps I made</h2>
      {stacked || reduced ? APPS.map((a) => <StackedApp key={a.name} app={a} still={reduced} />) : <Stage />}
    </Chapter>
  );
}
