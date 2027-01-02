import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Chapter from '../Chapter';
import { Kicker } from '../ui';
import { useExperience } from '@/store/useExperience';

// "Hello": the person behind the products. The screen holds still here, and the scroll
// throws the things in from their own sides: the photo lands, the tape sticks on it,
// the words and the facts follow. Then each one leaves on its own way.

const STATS = [
  { n: '9+', label: 'years at Amex' },
  { n: '6', label: 'apps built solo' },
  { n: '0', label: 'templates used' },
  { n: '∞', label: 'black coffee' },
] as const;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const settle = (v: number) => 1 - Math.pow(1 - v, 3);
const leave = (v: number) => v * v;

// The story runs from 0 (its top edge enters the screen) to 1 (its bottom edge leaves).
const OUT = [0.66, 0.9];

interface Path {
  /** when it comes in */
  at: [number, number];
  /** x vw, y svh, turn, size: where it comes from and where it goes */
  from: [number, number, number, number];
  to: [number, number, number, number];
}

function Fly({ p, path, children, className }: { p: MotionValue<number>; path: Path; children: ReactNode; className?: string }) {
  const still = useExperience((s) => s.reducedMotion);
  const way = (k: 0 | 1 | 2 | 3) => (v: number) => {
    const rest = k === 3 ? 1 : 0;
    const a = settle(clamp((v - path.at[0]) / (path.at[1] - path.at[0])));
    const b = leave(clamp((v - OUT[0]) / (OUT[1] - OUT[0])));
    return rest + (path.from[k] - rest) * (1 - a) + (path.to[k] - rest) * b;
  };
  const x = useTransform(p, (v) => `${way(0)(v)}vw`);
  const y = useTransform(p, (v) => `${way(1)(v)}svh`);
  const rotate = useTransform(p, way(2));
  const scale = useTransform(p, way(3));
  const opacity = useTransform(p, (v) => clamp((v - path.at[0]) / ((path.at[1] - path.at[0]) * 0.45)) * (1 - clamp((v - OUT[0] - 0.08) / (OUT[1] - OUT[0] - 0.1))));
  return (
    <motion.div className={className} style={still ? undefined : { x, y, rotate, scale, opacity, willChange: 'transform, opacity' }}>
      {children}
    </motion.div>
  );
}

export default function About() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useExperience((s) => s.reducedMotion);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const tape = useTransform(p, (v) => 1 + 1.6 * (1 - settle(clamp((v - 0.32) / 0.07))));
  const tapeOn = useTransform(p, [0.32, 0.345], [0, 1]);
  return (
    <Chapter id="about" label="Hello" pinned>
      <div ref={ref} className="hello" data-still={still}>
        <div className="hello-stage">
          <Fly p={p} className="hello-photo" path={{ at: [0.08, 0.36], from: [-62, 26, -26, 1.12], to: [-46, -30, -14, 0.9] }}>
            <img src="/assets/portrait-studio.jpg" alt="Aakash in his home studio at night — a guitar, synth and a code-lit monitor behind him" />
            <motion.i style={still ? undefined : { scale: tape, opacity: tapeOn }} />
          </Fly>
          <div className="hello-words">
            <Fly p={p} path={{ at: [0.12, 0.34], from: [30, 0, 0, 1], to: [20, -16, 0, 1] }}>
              <Kicker n="02" accent="var(--gold)" plain>
                Hello
              </Kicker>
            </Fly>
            <h2>
              <Fly p={p} path={{ at: [0.13, 0.37], from: [58, 4, 5, 1], to: [52, -12, 6, 1] }}>
                Obsessed with how it works —
              </Fly>
              <Fly p={p} className="hello-feel" path={{ at: [0.17, 0.4], from: [64, 12, 9, 1], to: [60, 2, -6, 1] }}>
                and how it feels.
              </Fly>
            </h2>
            <Fly p={p} path={{ at: [0.2, 0.42], from: [44, 20, 0, 1], to: [44, 14, 0, 1] }}>
              <p>
                <strong>Products at American Express by day.</strong> My own apps by night.
              </p>
            </Fly>
            <ul>
              {STATS.map((s, i) => (
                <li key={s.label}>
                <Fly p={p} path={{ at: [0.24 + i * 0.022, 0.4 + i * 0.022], from: [8 + i * 5, 46, i % 2 ? 16 : -16, 0.7], to: [10 + i * 12, 34 + i * 8, i % 2 ? 24 : -20, 0.9] }}>
                  <span>
                    <b>{s.n}</b> {s.label}
                  </span>
                </Fly>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Chapter>
  );
}
