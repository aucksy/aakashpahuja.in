import { useRef } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { Phones, seg, type Clock, type MomentProps } from './kit';

// Bank messages come in, and one number tells what is left. The sums are those of
// the app screens shown after it: 1,24,000 in, 91,241 out, 32,759 left.

const IN = 124_000;
const OUT = [
  { kg: 25_600, what: 'Travel', c: '#b57bf5' },
  { kg: 15_480, what: 'Groceries', c: '#dba935' },
  { kg: 11_900, what: 'Bills', c: '#2fb5c9' },
  { kg: 11_451, what: 'Eating out', c: '#f0609a' },
  { kg: 26_810, what: 'All the rest', c: '#4caf7d' },
].map((m, i) => ({ ...m, a: 0.02 + i * 0.1, b: 0.2 + i * 0.1 }));
const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function Message({ t, i }: { t: Clock; i: number }) {
  const m = OUT[i];
  const side = i % 2 ? 1 : -1;
  const x = useTransform(t, (v) => `${side * ((1 - seg(v, m.a, m.a + 0.1)) * 90 + 5 * (1 - seg(v, m.b - 0.05, m.b + 0.04)))}cqw`);
  const y = useTransform(t, (v) => `${(1 - seg(v, m.a, m.a + 0.1)) * 26 - seg(v, m.b - 0.05, m.b + 0.05) * 32}cqh`);
  const rotate = useTransform(t, (v) => side * ((1 - seg(v, m.a, m.a + 0.1)) * 22 + 2.5));
  const scale = useTransform(t, (v) => 1 - 0.72 * seg(v, m.b - 0.05, m.b + 0.05));
  const opacity = useTransform(t, (v) => seg(v, m.a, m.a + 0.03) * (1 - seg(v, m.b, m.b + 0.05)));
  return (
    <motion.div className="sms" style={{ x, y, rotate, scale, opacity }}>
      <i style={{ background: m.c }} />
      <span>
        <small>Message from your bank</small>
        {rupees(m.kg)} spent
      </span>
      <b>{m.what}</b>
    </motion.div>
  );
}

export default function SpendsMoment({ t, screens }: MomentProps) {
  const num = useRef<HTMLElement>(null);
  useMotionValueEvent(t, 'change', (v) => {
    const left = OUT.reduce((n, m) => n - m.kg * seg(v, m.b - 0.01, m.b + 0.05), IN);
    if (num.current) num.current.textContent = rupees(left);
  });
  const out = useTransform(t, (v) => 1 - seg(v, 0.7, 0.8));
  const grow = useTransform(t, (v) => 1 + 0.16 * seg(v, 0.6, 0.68));
  return (
    <div className="moment">
      <motion.div className="left" style={{ opacity: out, scale: grow }}>
        <p>Left until payday</p>
        <strong ref={num}>{rupees(IN)}</strong>
      </motion.div>
      <div className="sms-box">
        {OUT.map((m, i) => (
          <Message key={m.what} t={t} i={i} />
        ))}
      </div>
      <Phones t={t} screens={screens} from={0.72} />
    </div>
  );
}
