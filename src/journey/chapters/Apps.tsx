import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { motion, useAnimationFrame, useInView, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Chapter from '../Chapter';
import { useExperience } from '@/store/useExperience';
import { isTouch } from '@/lib/env';
import { APPS, MAIL, type AppEntry } from '../apps';
import { setNight } from '../night';
import { follow } from '../follow';
import Film from '../Film';
import type { MomentProps } from '../stage/moments/kit';
import MettleUpMoment from '../stage/moments/MettleUp';
import DialedMoment from '../stage/moments/Dialed';
import SpendsMoment from '../stage/moments/Spends';
import DigestMoment from '../stage/moments/Digest';
import ColorClosetMoment from '../stage/moments/ColorCloset';
import PauseMoment from '../stage/moments/Pause';

// The app showcase. Every app is a full-screen room with one moment of its own,
// played by the scroll, and the next room slides over it like a card. The same on a
// phone and a computer; only the places differ. Less motion: the last picture of
// each room, one under the other.

const MOMENTS: Record<AppEntry['moment'], ComponentType<MomentProps>> = {
  mettleup: MettleUpMoment,
  dialed: DialedMoment,
  spends: SpendsMoment,
  digest: DigestMoment,
  colorcloset: ColorClosetMoment,
  pause: PauseMoment,
};

const N = APPS.length;
// A third of a room's scroll slides the next card up, so the card moves about as
// fast as the finger (a room is 315svh on a phone).
const SLIDE = 1 / 3;
const PLAY = 0.62; // the moment is over here, then it rests

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function Copy({ app, t }: { app: AppEntry; t: MotionValue<number> }) {
  // On a phone the words come when the moment is over. On a wide screen they stay.
  const late = useTransform(t, (v) => clamp01((v - 0.74) / 0.12));
  const lateSeen = useTransform(late, (v) => (v < 0.02 ? 'hidden' : 'visible'));
  return (
    <div className="app-copy">
      <div className="app-name">
        <img className="app-icon" src={app.icon} alt="" width={64} height={64} />
        <h3 style={{ '--len': Math.max(6, app.name.length) } as CSSProperties}>{app.name}</h3>
      </div>
      <p className="app-tag">{app.tag}</p>
      <motion.div className="app-late" style={{ '--late': late, '--late-seen': lateSeen } as never}>
        <p className="app-desc">{app.desc}</p>
        <div className="app-links">
        {app.link && (
          <a className="app-link" href={app.link.href} target={app.link.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
            {app.link.label}
          </a>
        )}
        {app.film && <Film id={app.film} title={`${app.name}: the film`} label="Watch promo" />}
        </div>
        {app.link?.href.startsWith('mailto') && <p className="app-mail">{MAIL}</p>}
      </motion.div>
    </div>
  );
}

function Room({ app, index, pos, play, active }: { app: AppEntry; index: number; pos: MotionValue<number>; play: MotionValue<number>; active: boolean }) {
  const last = index === N - 1;
  const u = useTransform(pos, (v) => v - index);
  const t = useTransform(play, (v) => clamp01((v - index) / PLAY));
  const y = useTransform(u, (v) => (index === 0 ? '0%' : `${(1 - clamp01((v + SLIDE) / SLIDE)) * 101}%`));
  const under = useTransform(u, (v) => (last ? 0 : clamp01((v - 1 + SLIDE) / SLIDE)));
  const scale = useTransform(under, (v) => 1 - v * 0.09);
  const shade = useTransform(under, (v) => v * 0.62);
  const visibility = useTransform(u, (v) => ((v < -SLIDE && index > 0) || (v > 1.001 && !last) ? 'hidden' : 'visible'));
  const Moment = MOMENTS[app.moment];
  return (
    <motion.div className="room" data-app={app.moment} data-active={active} aria-hidden={!active} style={{ y, scale, visibility, zIndex: index, '--accent-app': app.accent } as never}>
      <i className="room-glow" />
      <div className="room-in">
        <Moment t={t} live={active} screens={app.screens} />
        <Copy app={app} t={t} />
      </div>
      <motion.i className="room-shade" style={{ opacity: shade }} />
    </motion.div>
  );
}

function Stage() {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: '120% 0px', once: true });
  // Measured against the stage and not the window: a phone's window grows and
  // shrinks with its address bar, and the scene must not jump when it does.
  const ratio = useRef(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      ratio.current = el.offsetHeight / (el.offsetHeight - (el.firstElementChild as HTMLElement).offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const pos = useTransform(scrollYProgress, (v) => Math.min(N, v * ratio.current * N));
  // The scenes play at a calm speed, also after a hard flick.
  const calm = useMotionValue(0);
  const touch = isTouch();
  useAnimationFrame((_, dt) => {
    calm.set(follow(calm.get(), pos.get(), dt, touch ? 0.475 : 0.6, 1.3));
  });
  const [active, setActive] = useState(0);
  useMotionValueEvent(pos, 'change', (v) => setActive(Math.max(0, Math.min(N - 1, Math.floor(v + SLIDE / 2)))));

  const onStage = useInView(ref, { margin: '-50% 0px' });
  useEffect(() => {
    setNight('apps', onStage && APPS[active].moment === 'dialed');
    return () => setNight('apps', false);
  }, [onStage, active]);

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + ((el.offsetHeight / ratio.current) * (i + PLAY)) / N, behavior: 'smooth' });
  };

  return (
    <div ref={ref} className="bleed rooms" style={{ '--rooms': N } as CSSProperties}>
      <div className="apps-stage">
        {/* the pictures of a room load before it comes */}
        {near && APPS.map((a, i) => <Room key={a.name} app={a} index={i} pos={pos} play={calm} active={i === active} />)}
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

function StillRoom({ app }: { app: AppEntry }) {
  const t = useMotionValue(1);
  const Moment = MOMENTS[app.moment];
  return (
    <div className="bleed room is-still" data-app={app.moment} data-active="true" style={{ '--accent-app': app.accent } as CSSProperties}>
      <i className="room-glow" />
      <div className="room-in">
        <Moment t={t} live={false} screens={app.screens} />
        <Copy app={app} t={t} />
      </div>
    </div>
  );
}

export default function Apps() {
  const reduced = useExperience((s) => s.reducedMotion);
  return (
    <Chapter id="apps" label="My Apps" pinned>
      <h2 className="sr-only">Apps I made</h2>
      {reduced ? APPS.map((a) => <StillRoom key={a.name} app={a} />) : <Stage />}
    </Chapter>
  );
}
