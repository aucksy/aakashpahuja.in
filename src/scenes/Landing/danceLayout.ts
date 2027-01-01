// Where every object stands while it dances. Geometry only: nothing in here knows
// about time, beats or springs.

interface Stander {
  big: boolean;
  hx: number; // home under the glass, 0..1
  hy: number;
}

export interface Spot {
  x: number; // from the centre of the canvas, in px
  y: number;
}

/** Size of an object, as a part of the short side of the screen. */
export function danceSize(big: boolean, portrait: boolean): number {
  return portrait ? (big ? 0.112 : 0.08) : big ? 0.098 : 0.07;
}

export const isPortrait = (w: number, h: number) => h > w * 1.1;

/** Wide screens: ONE ring, wider than tall, with equal steps along its edge, and big
 *  and small objects in turn. At the top of a jump an object is twice its size; the
 *  steps leave room for that. `hole`: on a very low screen (a phone on its side) the
 *  sound ring fills the height, so nobody stands above or below it. */
function ring(list: Stander[], w: number, h: number, hole: number): Spot[] {
  const base = Math.min(w, h);
  const rx = hole ? 0.42 * w : Math.min(0.64 * base, 0.43 * w);
  const ry = 0.36 * base;
  const n = list.length;
  // equal steps: walk the edge in small pieces
  const FINE = 1440;
  const at: number[] = [0];
  for (let i = 1; i <= FINE; i++) {
    const a = (i / FINE) * Math.PI * 2;
    const open = Math.abs(Math.sin(a) * rx) >= hole ? 1 : 0;
    at.push(at[i - 1] + open * Math.hypot(rx * Math.cos(a), ry * Math.sin(a)) * ((Math.PI * 2) / FINE));
  }
  const slots: Spot[] = [];
  for (let s = 0, i = 0; s < n; s++) {
    while (at[i] < (at[FINE] * (s + (hole ? 0.5 : 0))) / n) i++;
    const a = (i / FINE) * Math.PI * 2;
    slots.push({ x: Math.sin(a) * rx, y: -Math.cos(a) * ry });
  }
  const bigs = list.filter((o) => o.big).length;
  const bigSlots = new Set(Array.from({ length: bigs }, (_, k) => Math.floor((k * n) / bigs)));

  // Everyone goes round in the order of their homes, turned so that the walk is
  // short: then no two paths have to cross far.
  const out: Spot[] = new Array(n);
  for (const big of [true, false]) {
    const free = slots.filter((_, s) => bigSlots.has(s) === big);
    const who = list.map((o, i) => ({ o, i })).filter(({ o }) => o.big === big);
    const turn = (x: number, y: number) => (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
    who.sort((a, b) => turn(a.o.hx - 0.5, a.o.hy - 0.5) - turn(b.o.hx - 0.5, b.o.hy - 0.5));
    let best = 0;
    let least = Infinity;
    for (let r = 0; r < free.length; r++) {
      let walk = 0;
      who.forEach(({ o }, k) => {
        const s = free[(k + r) % free.length];
        walk += Math.hypot((o.hx - 0.5) * w - s.x, (o.hy - 0.5) * h - s.y);
      });
      if (walk < least) {
        least = walk;
        best = r;
      }
    }
    who.forEach(({ i }, k) => {
      const s = free[(k + best) % free.length];
      const inward = big ? 0.95 : 1;
      out[i] = { x: s.x * inward, y: s.y * inward };
    });
  }
  return out;
}

/** Phones: a loose crowd above and below the big waveform, clear of the sound and
 *  light switches. Random darts, then everybody pushes until there is room. */
function crowd(list: Stander[], w: number, h: number): Spot[] {
  let seed = 0x9e3779b9 >>> 0;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const zones = [
    { y0: 0.075 * h, y1: 0.27 * h },
    { y0: 0.735 * h, y1: 0.89 * h },
  ];
  const x0 = 0.1 * w;
  const x1 = 0.9 * w;
  const out: Spot[] = new Array(list.length);
  // three big ones in each band
  const sides: number[][] = [[], []];
  let bigs = 0;
  let smalls = 0;
  list.forEach((o, i) => sides[(o.big ? bigs++ : smalls++) % 2].push(i));
  sides.forEach((who, z) => {
    const { y0, y1 } = zones[z];
    const p = who.map((_, k) => ({ x: x0 + ((k + 0.5) / who.length) * (x1 - x0), y: y0 + rnd() * (y1 - y0) }));
    const r = who.map((i) => danceSize(list[i].big, true) * w);
    for (let round = 0; round < 260; round++) {
      for (let a = 0; a < p.length; a++) {
        for (let b = 0; b < a; b++) {
          const dx = p[a].x - p[b].x;
          const dy = p[a].y - p[b].y;
          const d = Math.hypot(dx, dy) || 1;
          const want = (r[a] + r[b]) * 1.45;
          if (d >= want) continue;
          const push = ((want - d) / d) * 0.24;
          p[a].x += dx * push;
          p[a].y += dy * push;
          p[b].x -= dx * push;
          p[b].y -= dy * push;
        }
      }
      for (const q of p) {
        q.x = Math.max(x0, Math.min(x1, q.x));
        q.y = Math.max(y0, Math.min(y1, q.y));
      }
    }
    who.forEach((i, k) => {
      out[i] = { x: p[k].x - w / 2, y: p[k].y - h / 2 };
    });
  });
  return out;
}

export function danceSpots(list: Stander[], w: number, h: number, hole: number): Spot[] {
  return isPortrait(w, h) ? crowd(list, w, h) : ring(list, w, h, hole);
}
