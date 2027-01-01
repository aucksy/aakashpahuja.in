// The apps on the showcase stage, in show order. Newest and biggest first.

export interface AppEntry {
  name: string;
  accent: string;
  tag: string;
  desc: string;
  icon: string;
  /** Phone screens, or round watch faces when `kind` is 'watch'. */
  screens: string[];
  kind?: 'phone' | 'watch';
  link?: { href: string; label: string };
  /** Shown instead of a link while an app is not public yet. */
  status?: string;
}

export const APPS: AppEntry[] = [
  {
    name: 'MettleUp',
    accent: 'var(--mettleup)',
    tag: 'Beat your last workout.',
    desc: 'A gym workout tracker. What you lifted in your previous workout sits right beside every set, so you always know the number to beat. It suggests the weight for this workout from your own history, and it works with no internet in the gym. Gyms use it too: members check in, see their plan and get their trainer’s workouts in the same app.',
    icon: '/assets/icon-mettleup.svg',
    screens: ['/assets/mettleup-home.webp', '/assets/mettleup-charts.webp', '/assets/mettleup-history.webp', '/assets/mettleup-plan.webp', '/assets/mettleup-gym.webp'],
    link: { href: 'https://mettleup.fit', label: 'Visit mettleup.fit' },
  },
  {
    name: 'Dialed',
    accent: 'var(--dialed)',
    tag: 'Moving watch faces for Wear OS.',
    status: 'In testing',
    desc: 'Choose a watch face on your phone, tap once, and wear it. The faces react to your day: light moves when you turn your wrist, the sky changes with the hour, and small dials show your steps, heart rate and battery. It needs an Android phone and a watch with Wear OS 6 or newer.',
    icon: '/assets/icon-dialed.webp',
    screens: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/assets/dialed-${n}.webp`),
    kind: 'watch',
  },
  {
    name: 'Spends',
    accent: 'var(--spends)',
    tag: "Know what's actually left.",
    desc: "Smart Cycle budgets by your salary and each card's own billing cycle — not the calendar month. It reads your bank SMS on-device with one-tap add, learning your categories and what to ignore, then puts recurring payments on autopilot, splits a single transaction across categories, adds home-screen widgets, and backs up encrypted to Drive. Private, offline-first, and fluent in ~25 Indian banks.",
    icon: '/assets/icon-spends-rounded.webp',
    screens: ['/assets/spends-home.webp', '/assets/spends-analytics.webp', '/assets/spends-recurring.webp', '/assets/spends-settings.webp'],
  },
  {
    name: 'Notification Digest',
    accent: 'var(--digest)',
    tag: 'A calmer phone, without missing what matters.',
    desc: 'Intercepts the noise and delivers clean, scheduled digests — while OTPs, calls and messages stay real-time. The inbox works like email: search, filters, swipes, and deep links back to the exact thread. And a quiet counter tallies every interruption you never felt.',
    icon: '/assets/icon-digest.webp',
    screens: ['/assets/nd-home.webp', '/assets/nd-inbox.webp'],
  },
  {
    name: 'ColorCloset',
    accent: 'var(--colorcloset)',
    tag: 'Outfits from the colours you already own.',
    desc: "A swipeable deck of colour pairings built only from your wardrobe — double-tap to save, mark what you've worn. It's tuned to your skin tone on the 10-point Monk scale and grounded in real colour science, and a gap engine names the one colour that unlocks the most new looks.",
    icon: '/assets/icon-colorcloset.webp',
    screens: ['/assets/cc-home.webp', '/assets/cc-skintone.webp', '/assets/cc-buy.webp'],
  },
  {
    name: 'Pause',
    accent: 'var(--pause)',
    tag: 'A minimal doom-scrolling interrupter.',
    desc: 'It watches the foreground app, and after your chosen stretch of continuous scrolling a calm glassmorphic overlay appears. Not a blocker — it breaks the momentum and hands the choice back to you. No accounts, no analytics; nothing ever leaves the device.',
    icon: '/assets/icon-pause.webp',
    screens: ['/assets/pause-home.webp', '/assets/pause-style.webp'],
  },
];
