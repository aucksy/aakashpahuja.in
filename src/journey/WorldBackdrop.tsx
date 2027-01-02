import { useEffect, useRef } from 'react';
import { useExperience } from '@/store/useExperience';
import { useIsPhone } from '@/lib/useIsMobile';
import { beatKick } from '@/audio/beat';
import { World, STOPS, type Look } from '@/world/World';
import { calmMoment, worldReady } from '@/world/ready';
import { CHAPTERS } from './chapters';

/**
 * The living world behind the page: one swarm of lights that turns into a new shape at
 * each place on the way down (galaxy, sea, corridor, globe, streams, embers, the edge
 * of a planet). By night they are stars, by day petals. It sleeps while a full-screen
 * scene covers it, and it slows nothing down: no film, no download.
 */

/** The places on the page, one for each stop of the world. */
const places = () => {
  const gates = document.querySelectorAll<HTMLElement>('.gate');
  const by = (id: string) => document.getElementById(id);
  return [by('hero'), by('about'), gates[0], by('career'), gates[1], by('gaming'), by('contact')] as (HTMLElement | null | undefined)[];
};

const COVERS = '.apps-stage, .weigh-night, .night-stage';
const ENTER_S = 2.5;

function hexOf(accent: string): [number, number, number] {
  const name = /var\((--[\w-]+)\)/.exec(accent)?.[1];
  const hex = (name ? getComputedStyle(document.documentElement).getPropertyValue(name) : accent).trim();
  const n = parseInt(hex.slice(1), 16);
  return Number.isNaN(n) ? [0.4, 0.5, 0.9] : [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export default function WorldBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  const isPhone = useIsPhone();
  const phone = useRef(isPhone);
  phone.current = isPhone;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let raf = 0;
    let undo = () => {};
    const state = useExperience.getState;

    const start = (world: World) => {
      const small = phone.current;
      let sharp = 1;
      const size = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w && h) world.resize(w, h, Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.5, Math.sqrt(1_900_000 / (w * h))) * sharp);
      };
      size();

      // --- where the page is ---
      let spots: { from: number; to: number }[] = [];
      const measure = () => {
        const vh = window.innerHeight;
        spots = [];
        for (const el of places()) {
          if (!el) break;
          const r = el.getBoundingClientRect();
          const top = r.top + window.scrollY;
          spots.push({ from: top + vh * 0.3, to: Math.max(top + vh * 0.3, top + r.height - vh * 0.3) });
        }
      };
      const flowAt = (y: number) => {
        for (let i = 0; i < spots.length; i++) {
          if (y <= spots[i].to) {
            if (i === 0 || y >= spots[i].from) return i;
            const last = spots[i - 1].to;
            return i - 1 + (y - last) / Math.max(1, spots[i].from - last);
          }
        }
        return Math.max(0, spots.length - 1);
      };
      let covered = false;
      const cover = () => {
        const vh = window.innerHeight;
        covered = [...document.querySelectorAll<HTMLElement>(COVERS)].some((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= 1 && r.bottom >= vh - 1 && Number(getComputedStyle(el).opacity) > 0.99;
        });
      };

      const v: Look = { time: 0, enter: 0, flow: 0, day: state().theme === 'light' ? 1 : 0, beat: 0, burst: 0, travel: 0, way: 0, tint: hexOf(CHAPTERS[0].accent), ptr: [0, 0, 0] };
      let then = performance.now();
      let born = 0;
      let tick = 0;
      let slow = 0;
      let goal = v.tint;
      let goalOf = '';
      const ptr = { x: 0, y: 0, on: 0 };

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const st = state();
        if (st.phase !== 'burst' && st.phase !== 'world') {
          then = now;
          return;
        }
        if (tick++ % 8 === 0) {
          cover();
          if (tick % 32 === 1) measure();
        }
        const ms = now - then;
        then = now;
        if (covered && born && v.enter >= 1) return;
        const dt = Math.min(0.05, ms / 1000);
        if (!born) born = now;

        // Too slow for a second: softer picture first, then fewer lights.
        if (v.enter >= 1 && ms < 400) {
          slow += ms > 24 ? 1 : -1.5;
          if (slow < 0) slow = 0;
          if (slow > 45) {
            slow = -60;
            if (sharp > 0.6) {
              sharp *= 0.75;
              size();
            } else world.lighten();
          }
        }

        const age = (now - born) / 1000;
        const e = Math.min(1, Math.max(0, age - 0.25) / ENTER_S);
        v.enter = st.reducedMotion ? 1 : 1 - Math.pow(1 - e, 2.2);
        if (e >= 1) v.enter = 1;
        v.burst = st.reducedMotion ? 0 : Math.max(0, Math.sin(Math.min(1, Math.max(0, age - 0.35) / 1.9) * Math.PI)) * 0.7;
        v.time += st.reducedMotion ? 0 : dt;
        const y = window.scrollY + window.innerHeight / 2;
        const to = flowAt(y);
        v.flow += (to - v.flow) * (1 - Math.exp(-dt * (Math.abs(to - v.flow) > 1.4 ? 14 : 6)));
        const page = document.documentElement.scrollHeight - window.innerHeight;
        v.way += (Math.min(1, window.scrollY / Math.max(1, page)) - v.way) * (1 - Math.exp(-dt * 3));
        v.travel = (v.time * 0.5 + (window.scrollY / window.innerHeight) * 2.6) % 12;
        v.beat = st.reducedMotion || !st.audioStarted ? 0 : beatKick(false);
        v.day += ((st.theme === 'light' ? 1 : 0) - v.day) * (1 - Math.exp(-dt * 4));
        const key = st.activeChapter + st.theme;
        if (key !== goalOf) {
          goalOf = key;
          goal = hexOf((CHAPTERS.find((c) => c.id === st.activeChapter) ?? CHAPTERS[0]).accent);
        }
        for (let i = 0; i < 3; i++) v.tint[i] += (goal[i] - v.tint[i]) * (1 - Math.exp(-dt * 2.5));
        ptr.on *= Math.exp(-dt * 1.6);
        v.ptr = [ptr.x, ptr.y, ptr.on];
        world.draw(v);
      };
      world.draw(v); // the first picture now, so the graphics card has done its work before the burst
      raf = requestAnimationFrame(frame);

      const onPtr = (e: PointerEvent) => {
        const h = window.innerHeight / 2;
        ptr.x = (e.clientX - window.innerWidth / 2) / h;
        ptr.y = -(e.clientY - h) / h;
        ptr.on = 1;
      };
      window.addEventListener('pointermove', onPtr, { passive: true });
      const ro = new ResizeObserver(size);
      ro.observe(canvas);
      undo = () => {
        window.removeEventListener('pointermove', onPtr);
        ro.disconnect();
      };
    };

    const rest = () => new Promise<void>((go) => ('requestIdleCallback' in window ? requestIdleCallback(() => go(), { timeout: 120 }) : setTimeout(go, 16)));
    void (async () => {
      try {
        await calmMoment(() => state().phase !== 'overture');
        if (!alive) return;
        const world = await World.build(canvas, phone.current ? 6500 : 12000, rest);
        if (alive) start(world);
      } catch (e) {
        console.warn('[world]', e); // the plain colour behind the canvas stays
      }
      worldReady.done = true;
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      undo();
    };
  }, []);

  return <canvas ref={ref} className="world" data-stops={STOPS.length} />;
}
