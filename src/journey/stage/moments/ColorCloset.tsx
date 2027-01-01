import { motion, useTransform } from 'framer-motion';
import { Phones, seg, type Clock, type MomentProps } from './kit';

// The app's own card deck: each outfit swipes away, and the room takes the colours
// of the next one. The clothes are the app's own drawings.

const LOOKS = [
  { top: '#1f2f57', low: '#cdb896', a: 'Navy', b: 'Beige', room: '#5a6fae' },
  { top: '#f4f1ea', low: '#5b3a26', a: 'White', b: 'Brown', room: '#b9805a' },
  { top: '#7a2436', low: '#33363d', a: 'Wine', b: 'Charcoal', room: '#b04b62' },
  { top: '#cbbf8d', low: '#17181c', a: 'Light khaki', b: 'Deep black', room: '#c7b469' },
];
const GO = [0.1, 0.27, 0.44]; // when each card leaves

function Shirt({ c }: { c: string }) {
  return (
    <svg viewBox="36 20 168 196" aria-hidden="true">
      <path d="M120 28 L150 40 L196 66 L180 110 L160 100 L160 196 Q160 208 148 208 L92 208 Q80 208 80 196 L80 100 L60 110 L44 66 L90 40 Z" fill={c} stroke="rgba(0,0,0,.28)" strokeWidth="1.2" />
      <path d="M80 100 L88 74 M160 100 L152 74" stroke="rgba(0,0,0,.2)" strokeWidth="2" fill="none" />
      <path d="M120 30 L100 46 L114 61 L120 49 Z M120 30 L140 46 L126 61 L120 49 Z" fill="rgba(0,0,0,.2)" />
      <path d="M120 50 V202" stroke="rgba(0,0,0,.16)" strokeWidth="2" />
      {[88, 116, 144, 172].map((y) => (
        <circle key={y} cx="120" cy={y} r="2.6" fill="rgba(255,255,255,.55)" />
      ))}
    </svg>
  );
}
function Trousers({ c }: { c: string }) {
  return (
    <svg viewBox="72 18 96 204" aria-hidden="true">
      <path d="M84 24 L156 24 L160 118 L150 210 Q149 216 143 216 L129 216 Q124 216 123 210 L120 150 L117 210 Q116 216 111 216 L97 216 Q91 216 90 210 L80 118 Z" fill={c} stroke="rgba(0,0,0,.28)" strokeWidth="1.2" />
      <path d="M84 24 L156 24 L157 40 L83 40 Z" fill="rgba(0,0,0,.18)" />
      <path d="M104 44 L106 206 M136 44 L134 206" stroke="rgba(0,0,0,.16)" strokeWidth="1.5" />
    </svg>
  );
}

function Look({ t, i }: { t: Clock; i: number }) {
  const l = LOOKS[i];
  const gone = (v: number) => (i < GO.length ? seg(v, GO[i], GO[i] + 0.12) : 0);
  const near = (v: number) => (i === 0 ? 1 : seg(v, GO[i - 1], GO[i - 1] + 0.12));
  const x = useTransform(t, (v) => `${gone(v) * 130}cqw`);
  const rotate = useTransform(t, (v) => gone(v) * (i % 2 ? 24 : 13));
  const y = useTransform(t, (v) => `${(1 - near(v)) * 5}cqh`);
  const scale = useTransform(t, (v) => 0.9 + 0.1 * near(v) - 0.12 * seg(v, 0.7, 0.88));
  const opacity = useTransform(t, (v) => 1 - seg(v, 0.78, 0.88)); // the app rises over it
  return (
    <motion.div className="look" style={{ x, y, rotate, scale, opacity, zIndex: LOOKS.length - i }}>
      <div>
        <Shirt c={l.top} />
        <i>+</i>
        <Trousers c={l.low} />
      </div>
      <p>
        {l.a} <span>and</span> {l.b}
      </p>
    </motion.div>
  );
}

function Light({ t, i }: { t: Clock; i: number }) {
  const opacity = useTransform(t, (v) => (i === 0 ? 1 : seg(v, GO[i - 1], GO[i - 1] + 0.12)));
  return <motion.i className="look-light" style={{ opacity, color: LOOKS[i].room }} />;
}

export default function ColorClosetMoment({ t, screens }: MomentProps) {
  return (
    <>
      <div className="room-back">
        {LOOKS.map((l, i) => (
          <Light key={l.a} t={t} i={i} />
        ))}
      </div>
      <div className="moment">
        {LOOKS.map((l, i) => (
          <Look key={l.a} t={t} i={i} />
        ))}
        <Phones t={t} screens={screens} from={0.7} />
      </div>
    </>
  );
}
