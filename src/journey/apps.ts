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
  /** Shown instead of a link while an app is not public yet. */
  status?: string;
}

export const APPS: AppEntry[] = [
  {
    name: 'MettleUp',
    moment: 'mettleup',
    accent: 'var(--mettleup)',
    tag: 'Beat your last workout.',
    desc: 'A gym workout tracker. Your previous workout sits beside every set, so you always know the number to beat. It works with no internet, and gyms use it too.',
    icon: '/assets/icon-mettleup.svg',
    screens: ['/assets/mettleup-history.webp', '/assets/mettleup-home.webp', '/assets/mettleup-charts.webp', '/assets/mettleup-plan.webp', '/assets/mettleup-gym.webp'],
    link: { href: 'https://mettleup.fit', label: 'Visit mettleup.fit' },
  },
  {
    name: 'Dialed',
    moment: 'dialed',
    accent: 'var(--dialed)',
    tag: 'Moving watch faces for Wear OS.',
    status: 'In testing',
    desc: 'Choose a face on your phone, tap once, and wear it. Light moves when you turn your wrist, and the sky changes with the hour. Needs an Android phone and Wear OS 6 or newer.',
    icon: '/assets/icon-dialed.webp',
    screens: [],
  },
  {
    name: 'Spends',
    moment: 'spends',
    accent: 'var(--spends)',
    tag: "Know what's actually left.",
    desc: 'It reads your bank messages on your phone, adds them up from payday to payday, and shows what is left. It works offline, and the messages stay on your phone.',
    icon: '/assets/icon-spends-rounded.webp',
    screens: ['/assets/spends-home.webp', '/assets/spends-analytics.webp', '/assets/spends-recurring.webp', '/assets/spends-settings.webp'],
  },
  {
    name: 'Notification Digest',
    moment: 'digest',
    accent: 'var(--digest)',
    tag: 'A calmer phone, without missing what matters.',
    desc: 'It holds the noise and gives it to you once, at a time you choose. Codes, calls and messages still come at once.',
    icon: '/assets/icon-digest.webp',
    screens: ['/assets/nd-home.webp', '/assets/nd-inbox.webp'],
  },
  {
    name: 'ColorCloset',
    moment: 'colorcloset',
    accent: 'var(--colorcloset)',
    tag: 'Outfits from the colours you already own.',
    desc: 'A deck of outfits from the clothes you already own, matched to your skin tone. It also names the one colour that gives you the most new looks.',
    icon: '/assets/icon-colorcloset.webp',
    screens: ['/assets/cc-home.webp', '/assets/cc-skintone.webp', '/assets/cc-buy.webp'],
  },
  {
    name: 'Pause',
    moment: 'pause',
    accent: 'var(--pause)',
    tag: 'A minimal doom-scrolling interrupter.',
    desc: 'Scroll for too long, and a calm screen asks if you want to go on. It does not block anything. You choose.',
    icon: '/assets/icon-pause.webp',
    screens: ['/assets/pause-home.webp', '/assets/pause-style.webp'],
  },
];
