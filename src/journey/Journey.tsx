import { startTransition, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useExperience } from '@/store/useExperience';
import SmoothScroll from './SmoothScroll';
import ChapterRail from './ChapterRail';
import Hero from './chapters/Hero';
import About from './chapters/About';
import Career from './chapters/Career';
import Apps from './chapters/Apps';
import Fitness from './chapters/Fitness';
import Guitar from './chapters/Guitar';
import Gaming from './chapters/Gaming';
import Contact from './chapters/Contact';
import './journey.css';

/** The gate into each half of the journey: one enormous word that grows out of
 *  the distance, fills the screen, and is flown THROUGH as you keep scrolling.
 *  Not a Chapter (no rail entry). */
function Gate({ word, sub, gradient }: { word: string; sub: string; gradient: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useExperience((s) => s.reducedMotion);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(p, [0.1, 0.45, 0.58, 0.82], [0.45, 1, 1.12, 5.5]);
  const opacity = useTransform(p, [0.12, 0.34, 0.62, 0.78], [0, 1, 1, 0]);
  const subOpacity = useTransform(p, [0.34, 0.44, 0.56, 0.62], [0, 1, 1, 0]);
  return (
    <section ref={ref} className="gate" data-still={reduced}>
      <div className="gate-stage">
        <motion.div className="gate-word" style={{ backgroundImage: gradient, ...(reduced ? null : { scale, opacity }) }}>
          {word}
        </motion.div>
        <motion.div className="gate-sub" style={reduced ? undefined : { opacity: subOpacity }}>
          {sub}
        </motion.div>
      </div>
    </section>
  );
}

/**
 * The travelling journey (§12–13). A centered content column (≤1080px) scrolls
 * over the fixed WebGL world; each chapter arrives as a set-piece. Hidden and
 * inert through the overture/burst, it fades in once the visitor is in the world.
 */
export default function Journey() {
  // Mounts only once the visitor is in the world. The first screen mounts alone;
  // the long tail follows when the arrival is over, so its mount cost can never
  // show up as a stutter in the fly-through.
  const [rest, setRest] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => startTransition(() => setRest(true)), 1500);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <>
      <SmoothScroll>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
          style={{ position: 'relative', zIndex: 2 }}
        >
          <main id="content" style={{ maxWidth: 1080, margin: '0 auto', padding: '0 clamp(22px,5vw,54px)' }}>
            <Hero />
            {rest && (
              <>
            <About />
            {/* The two halves (§ user): WORK (apps first, then the Amex day job)
                and PLAY (everything that recharges it) — each headed by a big
                playful divider that says what's inside. */}
            <Gate word="Work" sub="Amex by day · apps by night" gradient="linear-gradient(100deg,var(--cyan),var(--violet) 55%,var(--magenta))" />
            <Apps />
            <Career />
            <Gate word="Play" sub="muscle · music · monsters" gradient="linear-gradient(100deg,var(--gold),var(--coral),var(--magenta))" />
            <Fitness />
            <Guitar />
            <Gaming />
            <Contact />
              </>
            )}
          </main>
        </motion.div>
      </SmoothScroll>
      <ChapterRail />
    </>
  );
}
