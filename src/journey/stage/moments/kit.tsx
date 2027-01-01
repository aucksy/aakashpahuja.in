import { useRef, type CSSProperties } from 'react';
import { motion, useMotionValueEvent, useTransform, type MotionValue } from 'framer-motion';

// Shared parts of the app moments. `t` is the moment's own clock: 0 when the room
// has arrived, 1 when it is over. The scroll drives it.

export type Clock = MotionValue<number>;
export interface MomentProps {
  t: Clock;
  /** The room is on show: things that move by themselves may move. */
  live: boolean;
  screens: string[];
}

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
/** 0 before a, 1 after b, eased between. */
export const seg = (v: number, a: number, b: number) => smooth((v - a) / (b - a));

/** The moment ends with the real app: its screens rise and open like a hand of cards. */
export function Phones({ t, screens, from = 0.68 }: { t: Clock; screens: string[]; from?: number }) {
  // the places in the hand, the middle one first: 0, -1, 1 ... or -0.5, 0.5, -1.5 ...
  const places = screens.map((_, i) => i - (screens.length - 1) / 2).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
  const y = useTransform(t, (v) => `${(1 - seg(v, from, from + 0.2)) * 95}svh`);
  const open = useTransform(t, (v) => seg(v, from + 0.08, from + 0.28));
  // unpack the pictures just before they rise, so no phone comes up dark
  const ref = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  useMotionValueEvent(t, 'change', (v) => {
    if (ready.current || v < from - 0.35) return;
    ready.current = true;
    ref.current?.querySelectorAll('img').forEach((img) => void img.decode().catch(() => undefined));
  });
  const visibility = useTransform(t, (v) => (v < from ? 'hidden' : 'visible'));
  return (
    <motion.div ref={ref} className="phones" style={{ y, visibility, '--open': open } as never} data-count={screens.length}>
      {screens.map((s, i) => (
        <div key={s} className="device-phone" style={{ '--s': places[i], '--a': Math.abs(places[i]), zIndex: screens.length - i } as CSSProperties}>
          <img src={s} alt="" decoding="async" draggable={false} />
        </div>
      ))}
    </motion.div>
  );
}
