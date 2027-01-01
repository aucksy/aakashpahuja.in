import { motion, useTransform } from 'framer-motion';
import { clamp, Phones, seg, type MomentProps } from './kit';

// The feed goes faster and faster, and then it stops.

const POSTS = Array.from({ length: 16 }, (_, i) => ({ a: (i * 67 + 20) % 360, b: (i * 67 + 90) % 360, tall: i % 3 === 0 }));

export default function PauseMoment({ t, live, screens }: MomentProps) {
  const feed = useTransform(t, (v) => `${-88 * Math.pow(clamp(v / 0.44), 2.1)}%`);
  const calm = useTransform(t, (v) => seg(v, 0.44, 0.52));
  const back = useTransform(t, (v) => 1 - 0.14 * seg(v, 0.7, 0.88));
  const out = useTransform(t, (v) => 1 - seg(v, 0.8, 0.9)); // the app rises over it
  const ring = useTransform(t, (v) => 0.7 + 0.3 * seg(v, 0.44, 0.56));
  return (
    <div className="moment">
      <motion.div className="scroller device-phone" style={{ scale: back, opacity: out }}>
        <motion.div className="feed" style={{ y: feed }}>
          {POSTS.map((p, i) => (
            <div key={i} data-tall={p.tall}>
              <i style={{ background: `hsl(${p.a} 60% 55%)` }} />
              <b style={{ background: `linear-gradient(${p.a}deg, hsl(${p.a} 70% 52%), hsl(${p.b} 72% 42%))` }} />
              <span />
            </div>
          ))}
        </motion.div>
        <motion.div className="hush" style={{ opacity: calm }}>
          <motion.i style={{ scale: ring }}>
            <em data-live={live} />
          </motion.i>
          <strong>Pause</strong>
          <p>You scrolled for 10 minutes. Do you want to go on?</p>
        </motion.div>
      </motion.div>
      <Phones t={t} screens={screens} from={0.72} />
    </div>
  );
}
