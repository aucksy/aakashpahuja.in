import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useExperience } from '@/store/useExperience';

type Side = 'left' | 'right' | 'up' | 'grow' | 'drop';
type Place = 'below' | 'in' | 'above';

// [x in vw, y in px, turn, size]: where a thing waits before it comes in.
const WAIT: Record<Side, [number, number, number, number]> = {
  left: [-26, 20, -5, 1],
  right: [26, 20, 5, 1],
  up: [0, 110, 0, 1],
  grow: [0, 70, 0, 0.72],
  drop: [0, 130, -9, 0.86],
};

/** Where a block stands: under the screen, on it, or over it. Changes both ways. */
export function usePlace<T extends HTMLElement>(last = false) {
  const ref = useRef<T>(null);
  const [place, setPlace] = useState<Place>('below');
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => setPlace(e.isIntersecting ? 'in' : e.boundingClientRect.top < 0 ? 'above' : 'below'),
      { rootMargin: last ? '-7% 0px -3% 0px' : '-7% 0px -13% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [last]);
  return [ref, place] as const;
}

/** A block that travels in from its side when you reach it, and out again when you
 *  leave it, in both directions. The outer box stands still, so the page never moves.
 *  `last`: for the end of the page, where a block can not rise far. */
export default function Enter({ children, from = 'up', delay = 0, last = false, className, style }: { children: ReactNode; from?: Side; delay?: number; last?: boolean; className?: string; style?: CSSProperties }) {
  const [ref, place] = usePlace<HTMLDivElement>(last);
  const reduced = useExperience((s) => s.reducedMotion);
  const [x, y, rotate, scale] = WAIT[from];
  return (
    <div ref={ref} className={className} style={style}>
      <motion.div
        initial={false}
        animate={
          reduced
            ? { opacity: place === 'in' ? 1 : 0 }
            : place === 'in'
              ? { opacity: 1, x: '0vw', y: 0, rotate: 0, scale: 1 }
              : place === 'below'
                ? { opacity: 0, x: `${x}vw`, y, rotate, scale }
                : { opacity: 0, x: `${-x * 0.5}vw`, y: -90, rotate: -rotate, scale: 0.94 }
        }
        transition={
          place === 'in'
            ? { type: 'spring', stiffness: 88, damping: 17, mass: 0.9, delay, opacity: { duration: 0.35, delay } }
            : { duration: 0.42, ease: [0.5, 0, 0.8, 0.4] }
        }
        style={{ willChange: 'transform, opacity' }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** A number that counts up each time it comes on the screen. */
export function CountUp({ to, tail = '' }: { to: number; tail?: string }) {
  const [ref, place] = usePlace<HTMLSpanElement>();
  const reduced = useExperience((s) => s.reducedMotion);
  useEffect(() => {
    const el = ref.current;
    if (!el || place !== 'in' || reduced) return;
    const from = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - from - 120) / 1300);
      el.textContent = Math.round(to * (1 - Math.pow(1 - t, 4))) + tail;
      if (t < 1) raf = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = to + tail;
    };
  }, [place, reduced, to, tail, ref]);
  return <span ref={ref}>{to + tail}</span>;
}
