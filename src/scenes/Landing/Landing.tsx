import { useEffect, useState, lazy, Suspense } from 'react';
import { useExperience } from '@/store/useExperience';
import { audio } from '@/audio/AudioEngine';
import { loadSignal } from './loadSignal';
import EnterControls from './EnterControls';
import NoWebGLFallback from '@/components/NoWebGLFallback';
import Journey from '@/journey/Journey';
import WorldBackdrop from '@/journey/WorldBackdrop';

// The 3D stack (three + r3f + postprocessing) is code-split and streamed in
// after the initial shell paints — keeps first-load JS lean (§21).
const RippleGlass = lazy(() => import('./RippleGlass'));

/** Void gradient shown for the split-second before the glass shader streams in. */
function GlassLoader() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        background:
          'radial-gradient(1200px 820px at 12% -8%, rgba(96,80,210,0.30), transparent 60%), radial-gradient(1000px 720px at 104% 6%, rgba(38,132,168,0.22), transparent 55%), linear-gradient(#05060b,#04050a)',
      }}
    />
  );
}

/**
 * The whole experience: a persistent fixed WebGL world (overture ripple → burst
 * dance → neon city) with the overture HUD over it, and the scrolling Journey
 * (Hero → Apps → Fitness → Guitar → Gaming → Contact) that unlocks once
 * the visitor is inside. One continuous world — never a page load (§01).
 */
export default function Landing() {
  const hasWebGL = useExperience((s) => s.hasWebGL);
  const phase = useExperience((s) => s.phase);

  // The fly-through runs on the compositor; give it two frames to start before
  // React does the heavy work of mounting the journey, so neither can stall it.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (phase !== 'world') return;
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setArrived(true));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [phase]);

  // Have the title fonts ready before the world opens, or the big opening line
  // lands in a fallback font and jumps when the real one arrives.
  useEffect(() => {
    if (phase !== 'loading') return;
    for (const f of ['700 90px "Clash Display"', '600 50px "Clash Display"', 'italic 400 90px "Instrument Serif"', '400 20px "Satoshi"', '500 20px "Satoshi"', '700 20px "Satoshi"']) {
      void document.fonts.load(f).catch(() => undefined);
    }
  }, [phase]);

  // Warm the track bytes so the Enter gesture has near-zero latency (§11, §21).
  useEffect(() => {
    void audio.preload();
  }, []);

  // The avatar walk-in was retired (§ user). Release its loader gate up-front,
  // exactly as the asset-absent fallback always did — the loader now runs on
  // the phrase clock + the world-video download alone (the proven phone path;
  // the count-in and burst are byte-identical to a missing-avatar load).
  useEffect(() => {
    loadSignal.avatarProgress = 1;
  }, []);

  // Leave the tab/app (switch tabs, minimise, lock the phone, background it on
  // mobile) → pause the music so it never plays into the background; return →
  // resume exactly where it left off. Pausing is gated to the world so the
  // sacred overture / beat-locked count-in is never touched; resume only
  // un-pauses what the background handler paused.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        if (useExperience.getState().phase === 'world') audio.pauseForBackground();
      } else {
        audio.resumeFromBackground();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (!hasWebGL) return <NoWebGLFallback />;

  return (
    <>
      {/* z:0 — the cinematic world video (city / beach) behind everything */}
      <WorldBackdrop />
      {/* z:1 — the glass canvas; at world the visitor flies through it */}
      <div className="glass-stage" data-open={phase === 'world'}>
        <Suspense fallback={<GlassLoader />}>
          <RippleGlass />
        </Suspense>
      </div>
      {phase === 'world' && (
        <div className="portal-light" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      )}
      <EnterControls />
      {/* The journey (Lenis + all its chapters + their canvas loops) is NOT
          mounted until we're in the world — so nothing competes with the
          overture / dance / beat-sync for frame budget. The landing runs alone,
          exactly as it did before the journey existed. */}
      {arrived && <Journey />}
    </>
  );
}
