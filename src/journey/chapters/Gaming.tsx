import { useRef, useState, type CSSProperties } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Chapter from '../Chapter';
import Enter, { usePlace } from '../Enter';
import { Kicker, h2Style } from '../ui';
import { useStacked } from '@/lib/useStacked';
import { useExperience } from '@/store/useExperience';

interface Game {
  title: string;
  tag: string;
  img: string;
  focus: number; // where the hero stands in the OPEN panel, 0 (left) .. 1 (right)
  pos: string; // crop of the wide art
  phonePos: string; // crop on a phone
  glow: string;
}

const GAMES: Game[] = [
  { title: 'Elden Ring', tag: 'The Lands Between', img: '/assets/game-elden-wide.webp', focus: 0.5, pos: '50% 50%', phonePos: '50% 50%', glow: '#e8c07d' },
  { title: 'Black Myth: Wukong', tag: 'The journey west', img: '/assets/game-wukong-wide.webp', focus: 0.6, pos: '73% 50%', phonePos: '73% 50%', glow: '#37d29b' },
  { title: 'God of War', tag: 'The Norse saga', img: '/assets/game-gow-wide.webp', focus: 0.45, pos: '50% 50%', phonePos: '47% 50%', glow: '#9db4ff' },
  { title: 'Phantom Blade Zero', tag: 'Sixty-six days to live', img: '/assets/game-phantom.webp', focus: 0.5, pos: '50% 22%', phonePos: '50% 22%', glow: '#d9a45f' },
];

// Mirrors .portals in journey.css (vw).
const N = 15;
const OPEN = 55;
const SLANT = 7;

/** Desktop: point at a world and it opens; the others slide aside. */
function Portals() {
  const [open, setOpen] = useState(0);
  const [ref, place] = usePlace<HTMLDivElement>();
  return (
    <div ref={ref} className="bleed portals" data-place={place}>
      {GAMES.map((g, i) => {
        const on = i === open;
        const x = i * N + (i > open ? OPEN - N : 0) - (i > 0 ? SLANT / 2 : 0);
        // Closed: slide the picture so its hero stands in the visible strip.
        const full = OPEN + SLANT;
        const shift = Math.max(N + SLANT - full, Math.min(0, (N + SLANT) / 2 - g.focus * full));
        return (
          <button
            key={g.title}
            type="button"
            className="portal"
            data-open={on}
            aria-pressed={on}
            aria-label={`${g.title}: ${g.tag}`}
            onPointerEnter={() => setOpen(i)}
            onFocus={() => setOpen(i)}
            onClick={() => setOpen(i)}
            style={{ '--glow': g.glow, '--i': i, transform: `translate3d(${x}vw,0,0)` } as CSSProperties}
          >
            <span className="portal-in">
              <img src={g.img} alt="" loading="lazy" decoding="async" draggable={false} style={{ objectPosition: g.pos, transform: on ? 'none' : `translate3d(${shift}vw,0,0)` }} />
              <i className="portal-shade" />
              <span className="portal-text is-small"><b>{g.title}</b></span>
              <span className="portal-text is-large"><b>{g.title}</b><span>{g.tag}</span></span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Phones: slanted full-width windows, the art drifts behind each one. */
function PortalCard({ g, still }: { g: Game; still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);
  return (
    <div ref={ref} className="portal-card" style={{ '--glow': g.glow } as CSSProperties}>
      <motion.img src={g.img} alt="" loading="lazy" decoding="async" draggable={false} style={{ objectPosition: g.phonePos, ...(still ? null : { y }) }} />
      <div className="portal-text">
        <b>{g.title}</b>
        <span>{g.tag}</span>
      </div>
    </div>
  );
}

export default function Gaming() {
  const stacked = useStacked();
  const reduced = useExperience((s) => s.reducedMotion);
  return (
    <Chapter id="gaming" label="Gaming">
      <Enter from="left">
        <Kicker n="07" accent="var(--violet)" plain>
          Gaming — four worlds
        </Kicker>
      </Enter>
      <Enter from="left" delay={0.06}>
        <h2 style={{ ...h2Style, maxWidth: '18ch' }}>Worlds the road passes through.</h2>
      </Enter>
      {stacked ? (
        <div className="bleed portal-stack">
          {GAMES.map((g, i) => (
            <Enter key={g.title} from={i % 2 ? 'right' : 'left'}>
              <PortalCard g={g} still={reduced} />
            </Enter>
          ))}
        </div>
      ) : (
        <Portals />
      )}
      <div className="link-row">
        <Enter from="up">
        <a className="link-pill is-full" href="https://www.youtube.com/@gamingots108" target="_blank" rel="noreferrer">
          Gaming on the Side on YouTube
        </a>
        </Enter>
        <Enter from="up" delay={0.08}>
        <a className="link-pill" href="https://www.instagram.com/gamingots108/" target="_blank" rel="noreferrer">
          @gamingots108 on Instagram
        </a>
        </Enter>
      </div>
    </Chapter>
  );
}
