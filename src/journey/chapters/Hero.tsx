import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Chapter from '../Chapter';
import { Reveal } from '../ui';
import { useIsMobile } from '@/lib/useIsMobile';
import { useExperience } from '@/store/useExperience';

const EASE = [0.2, 0.7, 0.2, 1] as const;

// Where each word flies as you leave: [x vw, y vh, turn deg, size].
const FLIGHT = [
  [-34, -38, -14, 1.7],
  [22, -52, 9, 2.2],
  [-46, -8, -20, 2.5],
  [10, 26, 7, 1.5],
  [44, -20, 16, 2.1],
  [-38, 20, -11, 2.0],
  [18, -34, 10, 1.6],
  [-16, 40, -8, 2.3],
  [38, 30, 13, 2.6],
];

/** One word: it lands on arrival, and flies past the camera on scroll. */
function Word({ text, n, accentStyle, out }: { text: string; n: number; accentStyle?: React.CSSProperties; out: MotionValue<number> }) {
  const [fx, fy, fr, fs] = FLIGHT[n % FLIGHT.length];
  const x = useTransform(out, (v) => `${fx * v}vw`);
  const y = useTransform(out, (v) => `${fy * v}vh`);
  const rotate = useTransform(out, (v) => fr * v);
  const scale = useTransform(out, (v) => 1 + (fs - 1) * v);
  const opacity = useTransform(out, [0, 0.35, 0.85], [1, 1, 0]);
  return (
    <motion.span style={{ x, y, rotate, scale, opacity }}>
      <motion.span
        variants={{
          hidden: { opacity: 0, y: 40, scale: 1.25 },
          show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.9, ease: EASE } },
        }}
        style={accentStyle}
      >
        {text}
      </motion.span>
    </motion.span>
  );
}

/** Plays on MOUNT: the hero is on screen the instant the world arrives. `delay`
 *  sequences the lines: line, line, subtext, cue, one cascade (§ user). */
function Words({ text, from = 0, delay = 0, accentWord, accentStyle, out }: { text: string; from?: number; delay?: number; accentWord?: string; accentStyle?: React.CSSProperties; out: MotionValue<number> }) {
  return (
    <motion.div className="hero-line" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 + delay } } }}>
      {text.split(' ').map((w, i) => (
        <Word key={i} text={w} n={from + i} out={out} accentStyle={w === accentWord ? accentStyle : undefined} />
      ))}
    </motion.div>
  );
}

/** SC-03 — the arrival. The hero statement over the living city. */
export default function Hero() {
  const isMobile = useIsMobile();
  const light = useExperience((s) => s.theme) === 'light';
  const reduced = useExperience((st) => st.reducedMotion);
  const { scrollY } = useScroll();
  const out = useTransform(scrollY, (v) => (reduced ? 0 : Math.max(0, Math.min(1, (v - 20) / (window.innerHeight * 0.8)))));
  const restOut = useTransform(out, [0, 0.4], [1, 0]);
  const obsessionStyle: React.CSSProperties = {
    fontFamily: 'var(--font-serif)',
    fontStyle: 'italic',
    background: 'linear-gradient(100deg,var(--cyan),var(--violet) 55%,var(--magenta))',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    // room for the italic overhang, or the clip cuts the last letter
    padding: '0 0.08em 0.08em 0',
    marginBottom: '-0.08em',
  };
  return (
    <Chapter id="hero" label="Hero">
      {/* Identity — MOBILE only: name + titles pinned to the top centre. On
          desktop the persistent HUD kicker (EnterControls, top-left) already
          names it — an in-content line here doubled the title (§ user). */}
      {isMobile && (
        <div style={{ position: 'absolute', top: 'clamp(16px,6vh,54px)', left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'clamp(21px,6.4vw,30px)', letterSpacing: '-0.01em', color: 'var(--ink)' }}>Aakash Pahuja</div>
          {/* light world: black (accent teal is too faint on the sand); dark: unchanged */}
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', color: light ? '#191320' : 'var(--cyan)', marginTop: 6 }}>Vibe Coder</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: light ? '#191320' : 'var(--muted)', marginTop: 4 }}>Digital Product Manager</div>
        </div>
      )}

      {/* Hero statement — two big lines; "obsession" in the accent gradient.
          Sequenced (§ user): line 1's words are all launched by ~0.38s, line 2
          begins at ~0.45s, subtext ~0.85s, cue ~1.15s — a clear top-to-bottom
          cascade that settles in under 2s. */}
      <div className="hero-wide">
      <Words text="Products aren't built with prompts." out={out} />
      <Words text="They're forged through obsession" from={5} delay={0.35} accentWord="obsession" accentStyle={obsessionStyle} out={out} />

      <motion.div style={{ opacity: restOut }}>
      {/* Subtext — the promise under the statement (§ user). */}
      <Reveal delay={0.85} immediate>
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'clamp(15.5px,2vw,21px)',
            lineHeight: 1.65,
            color: 'var(--muted)',
            maxWidth: '50ch',
            margin: 'clamp(16px,3vh,28px) 0 0',
            textShadow: '0 1px 30px rgba(5,6,11,0.4)',
          }}
        >
          I build and ship digital experiences end-to-end — and I sweat the last 2% most people never notice.{' '}
          <span style={{ color: 'var(--ink)' }}>Users feel it anyway.</span>
        </p>
      </Reveal>

      <Reveal delay={1.15} immediate>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 'clamp(22px,4vh,46px)', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--muted)' }}>
          <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}>
            Travel the path
          </motion.span>
          <span style={{ fontSize: 16 }}>↓</span>
        </div>
      </Reveal>
      </motion.div>
      </div>
    </Chapter>
  );
}
