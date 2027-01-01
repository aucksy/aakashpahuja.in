import Chapter from '../Chapter';
import { Kicker, Reveal } from '../ui';
import { ReelTile } from '../ReelTile';
import WeighIn, { WeighList } from '../stage/WeighIn';
import { useExperience } from '@/store/useExperience';

const HEVY = 'https://hevy.com/user/aucksy';

// Workout reel covers (saved locally in public/assets). Same square-tile
// pattern as the Guitar chapter; the Hevy pill sits after them.
const REELS = [
  { href: 'https://www.instagram.com/reel/ComBPwdgzXx/', cover: '/assets/workout-1.webp' },
  { href: 'https://www.instagram.com/reel/CpjoO7jomOk/', cover: '/assets/workout-2.webp' },
];

export default function Fitness() {
  const reduced = useExperience((s) => s.reducedMotion);
  const header = (
    <>
      <Kicker n="05" accent="var(--coral)" plain>
        Fitness — the lifting saga
      </Kicker>
      <p className="weigh-since">Lifted in the gym since 2022</p>
    </>
  );
  return (
    <Chapter id="fitness" label="Fitness" pinned>
      <h2 className="sr-only">Fitness</h2>
      {reduced ? header : <WeighIn header={header} />}
      <WeighList reduced={reduced} />
      {/* Workout reels + the Hevy pill — same square-tile row as Guitar & Singing;
          anchored (~20% vh below the equivalences) to arrive with the section
          instead of sliding in on a further scroll */}
      <Reveal delay={0.05} margin="0px 0px -4% 0px">
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '0 0 6vh', justifyContent: 'center', alignItems: 'center' }}>
          {REELS.map((reel, i) => (
            <ReelTile key={reel.href} href={reel.href} cover={reel.cover} index={i} total={REELS.length} subject="workout" accent="var(--coral)" glowRgb="255,138,91" />
          ))}
          <a href={HEVY} target="_blank" rel="noreferrer" style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--coral)', textDecoration: 'none', padding: '10px 18px', border: '1px solid var(--glass-border)', borderRadius: 999 }}>
            The log on Hevy ↗
          </a>
        </div>
      </Reveal>
      {/* NASA asks for a credit. Keep it. */}
      <p className="picture-credits">Rocket pictures: Artemis I, 16 November 2022. NASA/Joel Kowsky and NASA/Walter Lindblom.</p>
    </Chapter>
  );
}
