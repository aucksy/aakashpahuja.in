import { useState } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { Phones, seg, type Clock, type MomentProps } from './kit';

// A storm of notifications, pulled into one calm card.

const NOISE = ['Flash sale ends tonight', 'Someone liked your photo', 'Your energy is full, play now', 'Rate your last order', 'Breaking news', 'Price drop on your list', '3 new jobs for you', 'You have a memory from 2021', 'Your cart misses you', 'People you may know', 'Free coins are waiting', 'Weekend offers are here', 'New video from a channel', 'Your weekly report'];
const SPOT = NOISE.map((_, i) => {
  const r = (n: number) => {
    const s = Math.sin((i + 1) * n) * 43758.5453;
    return s - Math.floor(s);
  };
  return { x: (i % 2 ? 1 : -1) * (6 + r(12.9) * 22), y: -38 + (i / (NOISE.length - 1)) * 76, r: (r(78.2) - 0.5) * 26, at: 0.01 + ((i * 5) % NOISE.length) * 0.021, c: `hsl(${Math.round(r(3.7) * 360)} 70% 60%)` };
});

function Note({ t, i }: { t: Clock; i: number }) {
  const s = SPOT[i];
  const pull = (v: number) => seg(v, 0.4 + (i % 5) * 0.012, 0.56 + (i % 5) * 0.012);
  const x = useTransform(t, (v) => `${s.x * (1 - pull(v))}cqw`);
  const y = useTransform(t, (v) => `${(s.y - seg(v, s.at, 0.4) * 5) * (1 - pull(v))}cqh`);
  const rotate = useTransform(t, (v) => s.r * (1 - pull(v)) + pull(v) * 40);
  const scale = useTransform(t, (v) => (0.3 + 0.7 * seg(v, s.at, s.at + 0.05)) * (1 - 0.85 * pull(v)));
  const opacity = useTransform(t, (v) => seg(v, s.at, s.at + 0.03) * (1 - seg(v, 0.52, 0.58)));
  return (
    <motion.div className="note" style={{ x, y, rotate, scale, opacity }}>
      <i style={{ background: s.c }} />
      {NOISE[i]}
    </motion.div>
  );
}

export default function DigestMoment({ t, screens }: MomentProps) {
  const [calm, setCalm] = useState(false);
  useMotionValueEvent(t, 'change', (v) => setCalm(v > 0.53));
  const scale = useTransform(t, (v) => 0.4 + 0.6 * seg(v, 0.5, 0.62));
  const opacity = useTransform(t, (v) => seg(v, 0.5, 0.56) * (1 - seg(v, 0.72, 0.8)));
  return (
    <div className="moment">
      {NOISE.map((n, i) => (
        <Note key={n} t={t} i={i} />
      ))}
      <motion.div className="digest" style={{ scale, opacity }} data-calm={calm}>
        <p>Your digest, 10:30 pm</p>
        <strong>106</strong>
        <span>notifications waited quietly today</span>
      </motion.div>
      <Phones t={t} screens={screens} from={0.72} />
    </div>
  );
}
