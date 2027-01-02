import Chapter from '../Chapter';
import Enter from '../Enter';
import { useIsMobile } from '@/lib/useIsMobile';

const LINKS = [
  { label: 'Email', value: 'connect@aakashpahuja.in', href: 'mailto:connect@aakashpahuja.in', accent: 'var(--cyan)' },
  { label: 'LinkedIn', value: 'linkedin.com/in/aakashpahuja', href: 'https://www.linkedin.com/in/aakashpahuja/', accent: 'var(--blue)' },
  { label: 'Instagram', value: '@aakashpahuja108', href: 'https://instagram.com/aakashpahuja108', accent: 'var(--magenta)' },
  { label: 'Gaming', value: 'youtube.com/@gamingots108', href: 'https://www.youtube.com/@gamingots108', accent: 'var(--violet)' },
  { label: 'Lifting', value: 'mettleup.fit/@aucksy', href: 'https://mettleup.fit/@aucksy', accent: 'var(--coral)' },
];

/** The arrival: the edge of a planet under the words, and the links fly in to it. */
export default function Contact() {
  const isMobile = useIsMobile();
  const renderCard = (l: (typeof LINKS)[number], from: 'up' | 'left' | 'right', delay: number) => (
    <Enter key={l.label} from={from} delay={delay} last>
      <a
        className="meet"
        href={l.href}
        target={l.href.startsWith('http') ? '_blank' : undefined}
        rel="noreferrer"
        style={{
          display: 'block',
          textDecoration: 'none',
          padding: '16px 24px',
          borderRadius: 16,
          background: 'var(--card-fill)',
          border: '1px solid var(--glass-border)',
          minWidth: 200,
        }}
      >
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: l.accent, marginBottom: 6 }}>{l.label}</div>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: 'var(--ink)' }}>{l.value}</div>
      </a>
    </Enter>
  );
  return (
    <Chapter id="contact" label="Contact">
      <div style={{ textAlign: 'center', maxWidth: 972, margin: '0 auto' }}>
        <Enter last>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, letterSpacing: '0.26em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 22 }}>
            {isMobile ? 'Arrival' : '08 · Arrival'}
          </div>
        </Enter>
        <Enter from="grow" delay={0.05} last>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'clamp(36px,7vw,84px)', lineHeight: 1.0, letterSpacing: '-0.03em', margin: 0, textWrap: 'balance' }}>
            The journey ends here —
            <br />
            <span style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', background: 'linear-gradient(100deg,var(--gold),var(--coral),var(--magenta))', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
              the conversation doesn't have to.
            </span>
          </h2>
        </Enter>

        {/* Email alone on the first line; the four social links in a row
            beneath, in order LinkedIn · Instagram · Gaming · Lifting (§ user). */}
        <div style={{ display: 'flex', justifyContent: 'center', margin: '48px 0 0' }}>
          {renderCard(LINKS[0], 'up', 0.1)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 14 }}>
          {LINKS.slice(1).map((l, i) => renderCard(l, i < 2 ? 'left' : 'right', 0.1 + Math.abs(i - 1.5) * 0.08))}
        </div>

        <Enter delay={0.2} last>
          <div style={{ marginTop: 64, fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--dim)' }}>
            Aakash Pahuja
          </div>
          {/* NASA asks for a credit. Keep it. */}
          <p className="picture-credits">Rocket pictures: Artemis I, 2022. NASA/Joel Kowsky and NASA/Walter Lindblom.</p>
        </Enter>
      </div>
    </Chapter>
  );
}
