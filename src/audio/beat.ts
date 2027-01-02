import { audio } from './AudioEngine';

/** How hard the music hits right now: 1 on a beat, then it dies away before the next.
 *  It reads the same clock and the same beat grid as the dancing icons, so whatever
 *  uses it lands together with them. It never touches the sound.
 *  `quiet`: the visitor came in without music; follow the icons' stand-in pulse. */
export function beatKick(quiet: boolean): number {
  if (quiet) {
    const PULSE = (Math.PI * 2) / 3; // RippleGlass: sin(time * 3)
    const since = (((performance.now() / 1000 - PULSE / 4) % PULSE) + PULSE) % PULSE;
    return 0.7 * Math.exp(-since * 5);
  }
  const at = audio.getPlaybackTime();
  const grid = audio.getGrid();
  if (at == null || !grid?.period || at < grid.firstBeat) return 0;
  return Math.exp(-((at - grid.firstBeat) % grid.period) * 6.5);
}
