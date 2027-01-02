import { type CSSProperties } from 'react';
import Chapter from '../Chapter';
import Enter, { CountUp } from '../Enter';
import { Kicker, h2Style } from '../ui';

// The day job, in one look: who, how big, what now, what before.

const scaleStyle: CSSProperties = {
  fontFamily: 'var(--font-serif)',
  fontStyle: 'italic',
  background: 'linear-gradient(100deg,var(--blue),var(--cyan) 60%,var(--violet))',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
};

const SIZE = [
  [19, '', 'markets on a new platform'],
  [90, '+', 'projects'],
  [500, '+', 'customer communications tested'],
] as const;

export default function Career() {
  return (
    <Chapter id="career" label="Career">
      <Enter from="left">
        <Kicker n="04" accent="var(--blue)" plain>
          Career
        </Kicker>
      </Enter>
      <Enter from="left" delay={0.05}>
        <h2 style={{ ...h2Style, maxWidth: '20ch' }}>
          Product management, <span style={scaleStyle}>at enterprise scale.</span>
        </h2>
      </Enter>
      <Enter from="right" delay={0.08}>
        <p className="job-role">
          <b>AMERICAN EXPRESS</b>
          Sr. Associate, Digital Product Management
        </p>
      </Enter>
      <div className="job-size">
        {SIZE.map(([n, tail, what], i) => (
          <Enter key={n} from="drop" delay={0.05 + i * 0.1}>
            <div className="job-one">
              <strong>
                <CountUp to={n} tail={tail} />
              </strong>
              <span>{what}</span>
            </div>
          </Enter>
        ))}
      </div>
      <dl className="job-lines">
        <Enter from="right">
          <div>
            <dt>Now</dt>
            <dd>One portal for customer communications in every market.</dd>
          </div>
        </Enter>
        <Enter from="right" delay={0.08}>
          <div>
            <dt>Also</dt>
            <dd>Four small businesses of my own, all closed.</dd>
          </div>
        </Enter>
      </dl>
    </Chapter>
  );
}
