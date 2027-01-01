/** One step of a playhead that follows the scroll without ever racing: close by it
 *  eases in, and far away it moves at `pace` a second, or faster the more it is
 *  behind. Further than `jump` away (a menu click), it goes there at once. */
export function follow(now: number, goal: number, dtMs: number, pace: number, jump: number): number {
  const d = goal - now;
  const far = Math.abs(d);
  if (far < 0.0004 || far > jump) return goal;
  const speed = Math.min(far * 7, Math.max(pace, far * 2.2));
  return now + Math.sign(d) * Math.min(far, (speed * Math.min(dtMs, 50)) / 1000);
}
