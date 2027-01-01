import { type CSSProperties } from 'react';
import Chapter from '../Chapter';
import { Kicker, Reveal, h2Style } from '../ui';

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
  ['19', 'markets moved to a modern platform'],
  ['90+', 'projects delivered'],
  ['500+', 'customer messages tested'],
];

export default function Career() {
  return (
    <Chapter id="career" label="Career">
      <Kicker n="04" accent="var(--blue)">
        Career
      </Kicker>
      <Reveal>
        <h2 style={{ ...h2Style, maxWidth: '20ch' }}>
          Product management, <span style={scaleStyle}>at enterprise scale.</span>
        </h2>
      </Reveal>
      <Reveal delay={0.08}>
        <p className="job-role">
          <b>AMERICAN EXPRESS</b>
          Sr. Associate, Digital Product Management
        </p>
      </Reveal>
      <div className="job-size">
        {SIZE.map(([n, what], i) => (
          <Reveal key={n} delay={0.12 + i * 0.1}>
            <strong>{n}</strong>
            <span>{what}</span>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.2}>
        <dl className="job-lines">
          <div>
            <dt>Now</dt>
            <dd>One portal to create, approve and send customer messages across markets.</dd>
          </div>
          <div>
            <dt>Also</dt>
            <dd>Founder of four small businesses, all closed: tech, clothing, groceries, music gear.</dd>
          </div>
        </dl>
      </Reveal>
    </Chapter>
  );
}
