// The apps on the showcase stage, in show order. Newest and biggest first.

export interface AppEntry {
  name: string;
  /** Which scene the scroll plays in this app's room. */
  moment: 'mettleup' | 'dialed' | 'spends' | 'digest' | 'colorcloset' | 'pause';
  accent: string;
  tag: string;
  desc: string;
  icon: string;
  /** Phone screens, the best one first. Each one shows once. */
  screens: string[];
  link?: { href: string; label: string };
  /** A film on YouTube, by its id. */
  film?: string;
}

export const MAIL = 'connect@aakashpahuja.in';

/** For an app that is still in testing: a ready email that asks for a place in the test group. */
function askToTest(app: string, extra?: string) {
  const body = [
    'Hi Aakash,',
    `I would like to try ${app}. Please add me to the test group.`,
    'My Google Play email address:\n[write it here]',
    ...(extra ? [extra] : []),
    'Thank you!',
  ].join('\n\n');
  const q = (s: string) => encodeURIComponent(s.replace(/\n/g, '\r\n'));
  return { href: `mailto:${MAIL}?subject=${q(`Please let me try ${app}`)}&body=${q(body)}`, label: 'Request early access' };
}

export const APPS: AppEntry[] = [
  {
    name: 'MettleUp',
    moment: 'mettleup',
    accent: 'var(--mettleup)',
    tag: 'Beat your last workout.',
    desc: 'Your previous workout sits beside every set.',
    icon: '/assets/icon-mettleup.svg',
    screens: ['/assets/mettleup-history.webp', '/assets/mettleup-home.webp', '/assets/mettleup-charts.webp', '/assets/mettleup-plan.webp', '/assets/mettleup-gym.webp'],
    link: { href: 'https://mettleup.fit', label: 'Visit mettleup.fit' },
  },
  {
    name: 'Dialed',
    moment: 'dialed',
    accent: 'var(--dialed)',
    tag: 'Moving watch faces for Wear OS.',
    desc: 'Pick a face on your phone, tap once and wear it.',
    icon: '/assets/icon-dialed.webp',
    screens: [],
    link: askToTest('Dialed', 'My watch (it needs Wear OS 6 or newer):\n[write its name here]'),
    film: 'jkYt1qsCS6o',
  },
  {
    name: 'Spends',
    moment: 'spends',
    accent: 'var(--spends)',
    tag: "Know what's actually left.",
    desc: 'It reads your bank messages and adds them up.',
    icon: '/assets/icon-spends-rounded.webp',
    screens: ['/assets/spends-home.webp', '/assets/spends-analytics.webp', '/assets/spends-recurring.webp', '/assets/spends-settings.webp'],
    link: askToTest('Spends'),
  },
  {
    name: 'Notification Digest',
    moment: 'digest',
    accent: 'var(--digest)',
    tag: 'A calmer phone, without missing what matters.',
    desc: 'Codes and calls come at once. The rest waits.',
    icon: '/assets/icon-digest.webp',
    screens: ['/assets/nd-home.webp', '/assets/nd-inbox.webp'],
    link: askToTest('Notification Digest'),
  },
  {
    name: 'ColorCloset',
    moment: 'colorcloset',
    accent: 'var(--colorcloset)',
    tag: 'Outfits from the colours you already own.',
    desc: 'Swipe through outfits that suit your skin tone.',
    icon: '/assets/icon-colorcloset.webp',
    screens: ['/assets/cc-home.webp', '/assets/cc-skintone.webp', '/assets/cc-buy.webp'],
    link: { href: 'https://play.google.com/store/apps/details?id=com.colorcloset.app', label: 'Get it on Google Play' },
  },
  {
    name: 'Pause',
    moment: 'pause',
    accent: 'var(--pause)',
    tag: 'A minimal doom-scrolling interrupter.',
    desc: 'If you scroll too long, it asks if you want to go on.',
    icon: '/assets/icon-pause.webp',
    screens: ['/assets/pause-home.webp', '/assets/pause-style.webp'],
    link: askToTest('Pause'),
  },
];
