import { useEffect, useRef } from 'react';
import { useExperience } from '@/store/useExperience';
import { audio } from '@/audio/AudioEngine';
import { beatKick } from '@/audio/beat';
import { DARK, LIGHT } from '@/theme/palettes';
import { lerpRgb } from '@/lib/color';

/**
 * The live waveform that rings the Enter button (§16.3). Before entering it
 * grows / pulses with the volume dial — a preview of the sound before you
 * commit. After entering it dances: each bar is one note of the track, and on
 * every beat the whole circle jumps and sends out a ring, together with the icons.
 */
const BARS = 96;
const LIFE = 0.62; // seconds that a ring lives
export default function WaveRing({ size = 320 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let raf = 0;
    let themeMix = useExperience.getState().theme === 'light' ? 1 : 0;
    const t0 = performance.now();
    let then = 0;
    let lastKick = 0;
    const rings: number[] = [];
    const len = new Float32Array(BARS);

    const draw = () => {
      const st = useExperience.getState();
      const reduced = st.reducedMotion;
      themeMix += ((st.theme === 'light' ? 1 : 0) - themeMix) * 0.06;
      const acc = lerpRgb(DARK.accent, LIGHT.accent, themeMix);
      const accCss = (a: number) => `rgba(${acc[0] | 0},${acc[1] | 0},${acc[2] | 0},${a})`;

      const t = (performance.now() - t0) / 1000;
      const dt = Math.min(0.1, t - then);
      then = t;
      const c = size / 2;
      const R0 = size * 0.3;
      const entered = st.phase !== 'overture';

      const kick = entered && !reduced ? beatKick(!st.audioStarted) : 0;
      if (kick - lastKick > 0.35) rings.push(0);
      lastKick = kick;
      const notes = entered ? audio.spectrum() : null;
      const R = R0 * (1 + kick * 0.07);

      ctx.clearRect(0, 0, size, size);
      ctx.lineCap = 'round';

      // The rings that a beat sends out.
      for (let i = rings.length - 1; i >= 0; i--) {
        rings[i] += dt / LIFE;
        const k = rings[i];
        if (k >= 1) {
          rings.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = accCss((1 - k) * (1 - k) * 0.75);
        ctx.lineWidth = 1 + (1 - k) * size * 0.008;
        ctx.beginPath();
        ctx.arc(c, c, R0 * (1.04 + 0.58 * (1 - (1 - k) * (1 - k))), 0, 6.2832);
        ctx.stroke();
      }

      ctx.strokeStyle = accCss(entered ? 0.55 + kick * 0.45 : 0.24 + st.volume * 0.6);
      ctx.lineWidth = size * (0.0065 + kick * 0.0035);
      ctx.beginPath();
      for (let i = 0; i < BARS; i++) {
        const a = (i / BARS) * 6.2832 - 1.5708;
        let goal: number;
        if (!entered) {
          const wobble = reduced ? 0.7 : 0.5 + 0.5 * Math.sin(t * 3.2 + i * 0.44);
          goal = 0.08 + wobble * st.volume * 0.42;
        } else {
          // low notes at the bottom, high notes at the top, the same on both sides
          const high = Math.abs(1 - (i / BARS) * 2);
          const note = notes ? notes[Math.round(2 * Math.pow(85, 1 - high))] / 255 : 0.5 + 0.2 * Math.sin(t * 2 + i * 0.44);
          goal = 0.06 + note * note * (0.2 + kick * 0.42);
        }
        // up at once, down slowly: that is what makes a bar jump
        len[i] = goal > len[i] ? goal : len[i] + (goal - len[i]) * Math.min(1, dt * 11);
        const r2 = R + Math.min(0.58, len[i]) * R0;
        ctx.moveTo(c + Math.cos(a) * R, c + Math.sin(a) * R);
        ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
      }
      ctx.stroke();

      // Faint base ring
      ctx.strokeStyle = accCss(0.14 + kick * 0.5);
      ctx.lineWidth = 1 + kick * 1.5;
      ctx.beginPath();
      ctx.arc(c, c, R, 0, 6.2832);
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        pointerEvents: 'none',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
      }}
    />
  );
}
