import { isLand } from './land';

// The shapes that the swarm of lights takes. Every shape is the same lights in other
// places, so one can always turn into the next. Unit: 1 = half the screen's height.

export type ShapeName = 'ring' | 'galaxy' | 'sea' | 'hall' | 'tube' | 'globe' | 'embers' | 'edge';

/** Length of the corridor that the gates fly through. The shader wraps it. */
export const TUNNEL = 12;

/** The same numbers on every visit. */
function dice(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PI2 = Math.PI * 2;

/** `aspect`: width by height of the window, so no lights are lost beside a phone. */
export function makeShape(name: ShapeName, n: number, aspect: number): Float32Array {
  const broad = Math.max(0.75, aspect * 1.2);
  const out = new Float32Array(n * 3);
  const r = dice(name.length * 7919 + n);
  const bell = () => (r() + r() + r() - 1.5) / 1.5;
  const put = (i: number, x: number, y: number, z: number) => {
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  };

  if (name === 'globe') {
    // Dots on a spiral over the ball: nearly all of them on land.
    const golden = Math.PI * (3 - Math.sqrt(5));
    const spots: number[] = [];
    const tries = Math.round(n * 2.9);
    for (let i = 0; i < tries; i++) {
      const y = 1 - ((i + 0.5) / tries) * 2;
      const flat = Math.sqrt(1 - y * y);
      const a = (i * golden) % PI2;
      const lon = (a * 180) / Math.PI - 180;
      if (!isLand(lon, (Math.asin(y) * 180) / Math.PI) && i % 19) continue;
      spots.push(Math.cos(a) * flat, y, -Math.sin(a) * flat);
    }
    const have = spots.length / 3;
    for (let i = 0; i < n; i++) {
      const s = Math.floor(r() * have) * 3;
      const own = i < have ? ((i * 7919) % have) * 3 : s; // mixed, so a light never walks in rows
      const lift = i < have ? 1 : 1 + r() * r() * 0.16;
      put(i, spots[own] * lift, spots[own + 1] * lift, spots[own + 2] * lift);
    }
    return out;
  }

  for (let i = 0; i < n; i++) {
    if (name === 'ring') {
      const a = r() * PI2;
      const d = 1 + bell() * 0.07;
      put(i, Math.cos(a) * d, Math.sin(a) * d, bell() * 0.07);
    } else if (name === 'galaxy') {
      const core = r() < 0.2;
      const d = core ? Math.abs(bell()) * 0.24 : 0.1 + Math.pow(r(), 0.72) * 0.95;
      const arm = (Math.floor(r() * 3) / 3) * PI2;
      const wide = core ? PI2 : 0.2 + 0.28 * (1 - d);
      const a = arm + Math.log(d + 0.08) * 2.5 + bell() * wide;
      const thick = core ? 0.11 : 0.035;
      put(i, Math.cos(a) * d, bell() * thick, Math.sin(a) * d);
    } else if (name === 'sea') {
      if (i % 8 === 0) put(i, (r() - 0.5) * 4.4 * broad, 0.15 + r() * 1.9, -3 - r() * 2); // stars over it
      else {
        // rows of light, as close to each other on the screen near the sky as at your feet
        const row = Math.round(r() * 54) / 54;
        const depth = 1.86 / (0.19 + row * 0.95);
        put(i, (r() - 0.5) * 2 * broad * depth * 0.4, -0.62, 3 - depth);
      }
    } else if (name === 'hall') {
      // a square corridor: rows of lights on four walls
      const side = Math.floor(r() * 4);
      const u = (Math.round(r() * 14) / 14 - 0.5) * 2;
      const w = 1.9;
      const h = 1.25;
      const z = Math.round(r() * 90) / 90;
      if (side < 2) put(i, u * w, side ? h : -h, z * TUNNEL);
      else put(i, side === 2 ? w : -w, u * h, z * TUNNEL);
    } else if (name === 'tube') {
      // six twisted streams
      const z = r();
      const a = (Math.floor(r() * 6) / 6) * PI2 + z * PI2 + bell() * 0.3;
      const d = 1.45 + bell() * 0.22;
      put(i, Math.cos(a) * d * 1.25, Math.sin(a) * d, z * TUNNEL);
    } else if (name === 'edge') {
      // only the top of a planet, most lights close to its edge
      const a = r() * PI2;
      const d = 0.12 + Math.pow(r(), 0.8) * 0.62;
      if (i % 6 === 0) put(i, (r() - 0.5) * 1.1 * broad, 1.22 + r() * 0.4, 0);
      else put(i, Math.cos(a) * Math.sin(d), Math.cos(d) * (1 + r() * r() * 0.012), Math.sin(a) * Math.sin(d));
    } else {
      put(i, (r() - 0.5) * 3.2 * broad, (r() - 0.5) * 3.4, 1.3 - r() * 4.5);
    }
  }
  return out;
}

/** Four fixed numbers for each light: when it leaves, its size, its colour, its turn. */
export function makeSeeds(n: number): Float32Array {
  const r = dice(4242);
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) out[i] = r();
  // Nineteen big ones. On the globe they stand for the 19 markets of the day job.
  for (let i = 0; i < 19; i++) out[i * 4 + 1] = 2;
  return out;
}
