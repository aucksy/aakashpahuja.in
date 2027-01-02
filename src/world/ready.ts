import { loadSignal } from '@/scenes/Landing/loadSignal';

/** The first screen waits for this before it opens: the world is built. */
export const worldReady = { done: false };

/** Waits for a good moment to build: the first screen is quiet and has measured the
 *  speed of the machine, or the three opening beats of the dance are over. Never
 *  during those beats. `entered` tells if the visitor pressed the button. */
export function calmMoment(entered: () => boolean): Promise<void> {
  const from = performance.now();
  let pressed = 0;
  return new Promise((go) => {
    const id = window.setInterval(() => {
      const now = performance.now();
      if (entered() && !pressed) pressed = now;
      const calm = pressed ? loadSignal.countInDone || now - pressed > 4500 : now - from > 2600;
      if (!calm) return;
      window.clearInterval(id);
      go();
    }, 80);
  });
}
