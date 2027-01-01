import Chapter from '../Chapter';
import { Kicker } from '../ui';
import Sing from '../stage/Sing';
import { useExperience } from '@/store/useExperience';

export default function Guitar() {
  const reduced = useExperience((s) => s.reducedMotion);
  return (
    <Chapter id="guitar" label="Guitar & Singing" pinned>
      <Sing
        still={reduced}
        head={
          <>
            <Kicker n="06" accent="#ff7cc0" plain>
              Guitar &amp; Singing
            </Kicker>
            <h2>{reduced ? 'I play and sing.' : 'Play the strings.'}</h2>
          </>
        }
      >
        <a className="link-pill" href="https://instagram.com/aakashpahuja108" target="_blank" rel="noreferrer">
          @aakashpahuja108
        </a>
      </Sing>
    </Chapter>
  );
}
