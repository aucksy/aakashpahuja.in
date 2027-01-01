import Chapter from '../Chapter';
import { Kicker } from '../ui';
import WeighIn, { WeighList } from '../stage/WeighIn';
import Lift from '../stage/Lift';
import { useExperience } from '@/store/useExperience';

const HEVY = 'https://hevy.com/user/aucksy';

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
      <Lift still={reduced}>
        <a className="link-pill" href={HEVY} target="_blank" rel="noreferrer">
          My log on Hevy
        </a>
      </Lift>
    </Chapter>
  );
}
