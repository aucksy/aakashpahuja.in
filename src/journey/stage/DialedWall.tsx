import { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { useExperience } from '@/store/useExperience';
import { rafWhenVisible } from '../rafWhenVisible';
import { Lens, Tiles, type P } from './wallMath';

// The Dialed app's home screen, alive and as large as the room: the wall glides
// from face to face, and the face in the middle goes to the watch. Drag it or tap
// a face, like in the app. The room says where the middle is (--ex, --ey).

/** Order = the cells of dialed-faces.webp (8 across). The colour lights the room. */
export const WALL: [name: string, room: string][] = [
  ['Soleil', '91,67,34'], ['Tourbillon', '34,58,91'], ['GT', '91,45,34'], ['Rally', '70,70,78'], ['Runway', '91,45,34'], ['Regatta', '34,58,91'], ['Sunray', '34,91,60'], ['Houndstooth', '91,67,34'],
  ['Insomnia', '91,67,34'], ['Selene', '34,58,91'], ['Abyss', '34,80,91'], ['Glen Check', '34,58,91'], ['Night Watch', '60,80,40'], ['Spiral', '34,58,91'], ['Tweed', '91,67,34'], ['Betta', '91,45,34'],
  ['Chalk Stripe', '34,58,91'], ['Herringbone', '60,68,84'], ['Raven', '58,40,96'], ['Swirl', '91,58,70'], ['Groove', '91,67,34'], ['Night Drive', '91,67,34'], ['Tape', '91,67,34'], ['Zip', '91,34,65'],
  ['Harbour', '34,80,91'], ['Whale', '34,80,91'], ['Doctor', '91,45,34'], ['Black Tie', '91,67,34'], ['Pleat', '91,34,44'], ['Kaleido', '78,34,91'], ['Aperture', '34,91,81'], ['Aloft', '73,91,34'],
  ['Canyon', '91,34,44'], ['Midnight', '91,67,34'], ['Horizon', '91,45,34'], ['Lantern', '91,67,34'], ['Record', '91,45,34'], ['Map', '91,67,34'], ['Pearls', '91,34,44'], ['Pebbles', '91,45,34'],
];
export const WALL_COLS = 8;
export const WALL_ROWS = 5;
export const WALL_SRC = '/assets/dialed-faces.webp';
export const FIRST_FACE = 2;

const REST_MS = 1500;
const ease = (t: number) => 1 - Math.pow(1 - t, 3.2);

export default function DialedWall({ live, onFace, zoom }: { live: boolean; onFace: (i: number) => void; zoom: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef(live);
  liveRef.current = live;
  const onFaceRef = useRef(onFace);
  onFaceRef.current = onFace;
  const reduced = useExperience((s) => s.reducedMotion);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let shape = 0.63;
    let tiles = new Tiles(WALL.length, shape);
    let ex = 0;
    let ey = 0;
    let near = 0; // the zoom that is painted
    let W = 0;
    let H = 0;
    let bead = 1;
    let cell = 1;
    let lens = new Lens(1, 1, tiles);
    let pan: P = { ...tiles.spots[FIRST_FACE] };
    let chosen = FIRST_FACE;
    let room = WALL[FIRST_FACE][1].split(',').map(Number);
    let dirty = true;
    let move: { from: P; over: P; way: P; to: number; t0: number; ms: number } | null = null;
    let restUntil = performance.now() + REST_MS;
    let drag: { x: number; y: number; far: number } | null = null;
    const recent = [FIRST_FACE];

    const atlas = new Image();
    let ready = false;
    const load = () => {
      if (atlas.src) return;
      atlas.src = WALL_SRC;
      void atlas.decode().then(() => {
        ready = true;
        dirty = true;
      }, () => undefined);
    };

    /** The size of the faces, from the size of the room and the zoom. */
    const focus = () => {
      near = zoom.get();
      const size = Math.sqrt(W * H) * 0.25;
      lens = new Lens((W * 0.68) / (size * 1.03), (H * 0.5) / (size * 1.03), tiles);
      bead = size * 1.3 * near;
      cell = bead * 1.03;
      dirty = true;
    };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const at = getComputedStyle(canvas);
      ex = W * (parseFloat(at.getPropertyValue('--ex')) || 0.5);
      // the words stand in the small screen (address bar shown), the wall fills the large one
      const small = canvas.closest('.room-in')?.querySelector<HTMLElement>('.app-copy')?.offsetHeight ?? H;
      ey = small * (parseFloat(at.getPropertyValue('--ey')) || 0.5);
      const now = (W * 0.68) / (H * 0.5);
      if (Math.abs(now / shape - 1) > 0.15) {
        shape = now;
        tiles = new Tiles(WALL.length, shape);
        pan = { ...tiles.spots[chosen] };
        move = null;
      }
      focus();
    };

    const away = (i: number): P => tiles.near({ x: tiles.spots[i].x - pan.x, y: tiles.spots[i].y - pan.y });
    const nearest = (): number => {
      let best = 0;
      let far = Infinity;
      for (let i = 0; i < WALL.length; i++) {
        const d = away(i);
        const f = d.x * d.x + d.y * d.y;
        if (f < far) {
          far = f;
          best = i;
        }
      }
      return best;
    };
    const glide = (to: number, ms: number, curve: number, now: number) => {
      const way = away(to);
      const l = Math.hypot(way.x, way.y) || 1;
      const from = { ...pan };
      const over = { x: from.x + way.x / 2 - (way.y / l) * curve, y: from.y + way.y / 2 + (way.x / l) * curve };
      move = { from, over, way, to, t0: now, ms };
    };

    const paint = () => {
      const mid = nearest();
      const goal = WALL[mid][1].split(',');
      let moved = false;
      room = room.map((v, i) => {
        const n = v + (Number(goal[i]) - v) * 0.07;
        if (Math.abs(n - v) > 0.05) moved = true;
        return n;
      });
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, Math.max(W, H) * 0.56);
      const rgb = room.map(Math.round).join(',');
      g.addColorStop(0, `rgb(${rgb})`);
      g.addColorStop(0.55, `rgba(${rgb},0.72)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      if (ready) {
        const S = atlas.naturalWidth / WALL_COLS;
        const list = WALL.map((_, i) => {
          const d = away(i);
          return { i, p: lens.place(d), k: lens.size(d) };
        }).filter((b) => b.k > 0.07).sort((a, b) => a.k - b.k);
        for (const b of list) {
          const x = ex + b.p.x * cell;
          const y = ey + b.p.y * cell;
          const r = (bead * b.k) / 2;
          if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) continue;
          ctx.fillStyle = '#5e5e64';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 6.2832);
          ctx.fill();
          ctx.fillStyle = '#1b1b20';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.955, 0, 6.2832);
          ctx.fill();
          const q = r * 0.9;
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, q, 0, 6.2832);
          ctx.clip();
          ctx.drawImage(atlas, (b.i % WALL_COLS) * S, Math.floor(b.i / WALL_COLS) * S, S, S, x - q, y - q, q * 2, q * 2);
          ctx.restore();
        }
      }

      return moved;
    };

    const frame = () => {
      load();
      const now = performance.now();
      if (move) {
        const t = Math.min(1, (now - move.t0) / move.ms);
        const e = ease(t);
        const { from, over, way } = move;
        const u = 1 - e;
        pan = {
          x: from.x * u * u + over.x * 2 * e * u + (from.x + way.x) * e * e,
          y: from.y * u * u + over.y * 2 * e * u + (from.y + way.y) * e * e,
        };
        dirty = true;
        if (t >= 1) {
          pan = { ...tiles.spots[move.to] };
          move = null;
          restUntil = now + REST_MS;
        } else if (t > 0.55 && chosen !== move.to) {
          // it is as good as there: the watch beside it puts the face on
          chosen = move.to;
          onFaceRef.current(chosen);
        }
      } else if (!drag && liveRef.current && !reduced && ready && now > restUntil) {
        const open = WALL.map((_, i) => i).filter((i) => {
          const d = away(i);
          const l = Math.hypot(d.x, d.y);
          return l > 1.5 && l < 3.6 && !recent.includes(i);
        });
        const to = open[Math.floor(Math.random() * open.length)] ?? (chosen + 1) % WALL.length;
        recent.push(to);
        if (recent.length > 12) recent.shift();
        glide(to, 1900, Math.random() < 0.5 ? 1.5 : -1.5, now);
      }
      if (zoom.get() !== near) focus();
      if (dirty) dirty = paint();
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      // the room may be a little smaller than the screen: work in parts of its box
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const down = (e: PointerEvent) => {
      move = null;
      drag = { ...local(e), far: 0 };
      canvas.setPointerCapture(e.pointerId);
    };
    const drift = (e: PointerEvent) => {
      if (!drag) return;
      const p = local(e);
      const dx = p.x - drag.x;
      const dy = p.y - drag.y;
      drag = { ...p, far: drag.far + Math.hypot(dx, dy) };
      pan = { x: pan.x - dx / cell, y: pan.y - dy / cell };
      dirty = true;
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      let to = nearest();
      if (drag.far < 6) {
        // a tap: go to the face under the finger
        const p = local(e);
        let best = Infinity;
        for (let i = 0; i < WALL.length; i++) {
          const q = lens.place(away(i));
          const f = Math.hypot(ex + q.x * cell - p.x, ey + q.y * cell - p.y);
          if (f < best) {
            best = f;
            to = i;
          }
        }
      }
      drag = null;
      glide(to, 700, 0, performance.now());
    };
    const cancel = () => {
      if (!drag) return;
      drag = null;
      glide(nearest(), 500, 0, performance.now());
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', drift);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const stop = rafWhenVisible(canvas, frame);
    return () => {
      stop();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', drift);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
    };
  }, [reduced, zoom]);

  return <canvas ref={ref} className="wall" />;
}
