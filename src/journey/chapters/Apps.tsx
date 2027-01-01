import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { motion, useInView, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Chapter from '../Chapter';
import { useExperience } from '@/store/useExperience';
import { APPS, type AppEntry } from '../apps';
import { setNight } from '../night';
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
const SLIDE = 0.17; // part of a room's scroll in which the next one slides over it
const PLAY = 0.78; // the moment is over here, then it rests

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
        {app.status && <p className="app-status">{app.status}</p>}
        {app.link && (
          <a className="app-link" href={app.link.href} target="_blank" rel="noreferrer">
            {app.link.label}
          </a>
        )}
      </motion.div>
    </div>
  );
}

function Room({ app, index, pos, active }: { app: AppEntry; index: number; pos: MotionValue<number>; active: boolean }) {
  const last = index === N - 1;
  const u = useTransform(pos, (v) => v - index);
  const t = useTransform(u, (v) => clamp01(v / PLAY));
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
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const pos = useTransform(scrollYProgress, (v) => v * N);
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
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * (i + PLAY)) / N, behavior: 'smooth' });
  };

  return (
    <div ref={ref} className="bleed rooms" style={{ '--rooms': N } as CSSProperties}>
      <div className="apps-stage">
        {/* the pictures of a room load before it comes */}
        {near && APPS.map((a, i) => <Room key={a.name} app={a} index={i} pos={pos} active={i === active} />)}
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
