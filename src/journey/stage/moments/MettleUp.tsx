import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { Phones, seg, type Clock, type MomentProps } from './kit';

// Beat your last workout, shown: a bar gets loaded to the previous weight, then one
// small plate more on each side. 20 kg bar + 2 x 25 + 2 x 5 = 80, + 2 x 1.25 = 82.5.

const STEPS = [
  { at: 0, kg: '20', say: 'The bar' },
  { at: 0.17, kg: '70', say: 'Load it' },
  { at: 0.32, kg: '80', say: 'Your previous workout' },
  { at: 0.55, kg: '82.5', say: 'This workout' },
];

function Plates({ src, t, a }: { src: string; t: Clock; a: number }) {
  const left = useTransform(t, (v) => `${(seg(v, a - 0.12, a) - 1) * 62}%`);
  const right = useTransform(t, (v) => `${(1 - seg(v, a - 0.12, a)) * 62}%`);
  const opacity = useTransform(t, (v) => seg(v, a - 0.12, a - 0.07));
  return (
    <>
      <motion.div className="bar-half" style={{ x: left, opacity }}>
        <img src={src} alt="" draggable={false} />
      </motion.div>
      <motion.div className="bar-half is-right" style={{ x: right, opacity }}>
        <img src={src} alt="" draggable={false} />
      </motion.div>
    </>
  );
}

export default function MettleUpMoment({ t, screens }: MomentProps) {
  const [step, setStep] = useState(() => 0);
  const bar = useRef<HTMLDivElement>(null);
  useMotionValueEvent(t, 'change', (v) => setStep(STEPS.reduce((n, s, i) => (v >= s.at ? i : n), 0)));
  // the bar takes the knock when a plate lands
  useEffect(() => {
    if (step) bar.current?.animate([{ transform: 'none' }, { transform: 'translateY(9px) rotate(0.5deg)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }, [step]);
  // and then it goes up
  const y = useTransform(t, (v) => `${-seg(v, 0.68, 0.84) * 130}cqh`);
  const out = useTransform(t, (v) => 1 - seg(v, 0.68, 0.76));
  return (
    <div className="moment">
      <motion.div className="lift-kg" style={{ opacity: out }} data-beat={step === 3}>
        <p>{STEPS[step].say}</p>
        <strong key={step}>
          {STEPS[step].kg}
          <small>kg</small>
        </strong>
      </motion.div>
      <motion.div className="bar" style={{ y }}>
        <div ref={bar}>
          <img src="/assets/bar-sleeve.webp" alt="" draggable={false} />
          <Plates src="/assets/bar-chrome.webp" t={t} a={0.55} />
          <Plates src="/assets/bar-white.webp" t={t} a={0.32} />
          <Plates src="/assets/bar-red.webp" t={t} a={0.17} />
          <img src="/assets/bar-shaft.webp" alt="" draggable={false} />
        </div>
      </motion.div>
      <Phones t={t} screens={screens} />
    </div>
  );
}
