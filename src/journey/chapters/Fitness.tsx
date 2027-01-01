import Chapter from '../Chapter';
import { Kicker, Reveal } from '../ui';
import { ReelTile } from '../ReelTile';
import WeighIn, { WeighList } from '../stage/WeighIn';
import { useExperience } from '@/store/useExperience';

const CC = 'https://creativecommons.org/licenses';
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
      <p className="weigh-since">Total lifted since 2022</p>
    </>
  );
  return (
    <Chapter id="fitness" label="Fitness" pinned>
      <h2 className="sr-only">Fitness</h2>
      {reduced ? header : <WeighIn header={header} />}
      <WeighList />
      {/* Workout reels + the Hevy pill — same square-tile row as Guitar & Singing;
          anchored (~20% vh below the equivalences) to arrive with the section
          instead of sliding in on a further scroll */}
      <Reveal delay={0.18} margin="0px 0px -20% 0px">
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '0 0 6vh', justifyContent: 'center', alignItems: 'center' }}>
          {REELS.map((reel, i) => (
            <ReelTile key={reel.href} href={reel.href} cover={reel.cover} index={i} total={REELS.length} subject="workout" accent="var(--coral)" glowRgb="255,138,91" />
          ))}
          <a href={HEVY} target="_blank" rel="noreferrer" style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--coral)', textDecoration: 'none', padding: '10px 18px', border: '1px solid var(--glass-border)', borderRadius: 999 }}>
            The log on Hevy ↗
          </a>
        </div>
      </Reveal>
      {/* The licences of these pictures ask for a credit. Keep it. */}
      <p className="picture-credits">
        Pictures, cut out from the originals: elephant by Nevit Dilmen (<a href={`${CC}/by-sa/3.0/`}>CC BY-SA 3.0</a>), bus by Jon Bennett (
        <a href={`${CC}/by/2.0/`}>CC BY 2.0</a>), whale by NOAA, jet by Toshi Aoki, JP Spotters (<a href={`${CC}/by-sa/3.0/`}>CC BY-SA 3.0</a>), rocket by
        Roland Arhelger (<a href={`${CC}/by-sa/4.0/`}>CC BY-SA 4.0</a>).
      </p>
    </Chapter>
  );
}
