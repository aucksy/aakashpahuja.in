import { useEffect, useRef } from 'react';
import { useExperience } from '@/store/useExperience';

// The weigh-in: one scroll-driven scene that shows what 2,691,645 kg looks like.
// Each act opens on a single real object filling the screen, then the camera
// pulls back until you can see how many of them it takes. Pure function of the
// scroll position, painted only when that position changes.

export const TOTAL_KG = 2_691_645; // Hevy · hevy.com/user/aucksy · given by Aakash, 1 Jan 2027

interface Act {
  src: string;
  each: number; // kg
  label: string;
  note: string;
  jitter: number; // animals wander, vehicles park
  gap: number; // cell size / object size
  end: number; // where the act ends on the 0..1 scroll
}

export const ACTS: Act[] = [
  { src: '/assets/weigh-elephant.webp', each: 6_000, label: 'African elephants', note: '6 tonnes each', jitter: 0.1, gap: 1.04, end: 0.28 },
  { src: '/assets/weigh-bus.webp', each: 12_000, label: 'full London buses', note: '12 tonnes each', jitter: 0, gap: 1.1, end: 0.47 },
  { src: '/assets/weigh-whale.webp', each: 150_000, label: 'blue whales', note: '150 tonnes each, the heaviest animal that ever lived', jitter: 0.06, gap: 1.06, end: 0.64 },
  { src: '/assets/weigh-jet.webp', each: 397_000, label: 'jumbo jets', note: '397 tonnes each, full of fuel and people', jitter: 0, gap: 1.08, end: 0.81 },
];
export const ROCKET = { src: '/assets/weigh-rocket-2.webp', kg: 2_965_000 };
const ROCKET_PART = TOTAL_KG / ROCKET.kg;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
const fmt = (n: number) => Math.round(n).toLocaleString();
/** 448.6 elephants → "449"; 6.78 jets → "6.8". */
const amount = (n: number) => (n < 10 ? (Math.round(n * 10) / 10).toLocaleString() : fmt(n));
export const countOf = (a: Act) => amount(TOTAL_KG / a.each);

/** Halved copies, so a 30px elephant is not a 1000px picture scaled every frame. */
function mips(img: HTMLImageElement): (HTMLImageElement | HTMLCanvasElement)[] {
  const out: (HTMLImageElement | HTMLCanvasElement)[] = [img];
  let src: HTMLImageElement | HTMLCanvasElement = img;
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  while (w > 72) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    if (!x) break;
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, w, h);
    out.push(c);
    src = c;
  }
  return out;
}
const pick = (m: (HTMLImageElement | HTMLCanvasElement)[], px: number) => {
  let i = 0;
  while (i < m.length - 1 && m[i + 1].width >= px) i++;
  return m[i];
};

// Stable per-object wander, so nothing flickers between frames.
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

export default function WeighIn({ header }: { header: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const kgRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const capRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!el || !canvas || !ctx) return;

    const art: (ReturnType<typeof mips> | null)[] = [...ACTS, ROCKET].map(() => null);
    let W = 0;
    let H = 0;
    let room = 0; // width the finished picture may use: clear of the chapter rail
    let dpr = 1;
    let last = -1;
    let raf = 0;
    let near = false;
    let loaded = false;

    const resize = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      room = W > 1180 ? W - 300 : W * 0.94;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      last = -1;
    };

    const text = (node: HTMLElement | null, s: string) => {
      if (node && node.textContent !== s) node.textContent = s;
    };

    /** One act at local time t; returns how many objects the camera can see. */
    const paintAct = (n: number, t: number): number => {
      const a = ACTS[n];
      const m = art[n];
      const exact = TOTAL_KG / a.each;
      const whole = exact < 10 ? Math.ceil(exact) : Math.round(exact);
      if (!m) return whole;
      const ratio = m[0].width / m[0].height;
      const cell = ratio * a.gap;
      // The grid that fills the stage best with this many objects.
      let cols = 1;
      let size = 0;
      for (let c = 1; c <= whole; c++) {
        const s = Math.min(room / (c * cell), (H * 0.87) / (Math.ceil(whole / c) * a.gap));
        if (s > size) {
          size = s;
          cols = c;
        }
      }
      const rows = Math.ceil(whole / cols);
      const close = Math.min(H * 0.86, (W * 0.86) / ratio);
      const pull = ease(clamp((t - 0.14) / 0.6));
      const h = close * Math.pow(size / close, pull);
      const w = h * ratio;
      const cw = h * cell;
      const ch = h * a.gap;
      // Start centred on one object, end centred on all of them.
      const fr = Math.floor((rows - 1) / 2);
      const fc = Math.floor((cols - 1) / 2);
      const hold = 1 - pull;
      const ox = W / 2 + ((cols - 1) / 2 - fc) * cw * hold;
      const oy = H / 2 + ((rows - 1) / 2 - fr) * ch * hold;
      const enter = ease(clamp(t / 0.14));
      const leave = ease(clamp((t - 0.9) / 0.1));
      const sprite = pick(m, w * dpr);
      let seen = 0;
      for (let i = 0; i < whole; i++) {
        const r = Math.floor(i / cols);
        const inRow = r === rows - 1 ? whole - r * cols : cols;
        const c = i - r * cols;
        const jx = a.jitter * noise(i) * cw * pull;
        const jy = a.jitter * noise(i + 500) * ch * pull;
        const x = ox + (c - (inRow - 1) / 2) * cw + jx;
        const y = oy + (r - (rows - 1) / 2) * ch + jy;
        if (x > 0 && x < W && y > 0 && y < H) seen++;
        if (x + w / 2 < 0 || x - w / 2 > W || y + h / 2 < 0 || y - h / 2 > H) continue;
        // Leaving: the crowd drops away, nearest row last.
        const fall = leave * (H * 0.5 + (rows - r) * ch * 0.3);
        ctx.globalAlpha = enter * (1 - leave);
        const part = i === whole - 1 && exact < 10 ? exact - (whole - 1) : 1;
        const dx = x - w / 2;
        const dy = y - h / 2 + (1 - enter) * H * 0.25 + fall;
        if (part < 1) {
          // The fraction: a ghost of the whole thing with only that much of it solid.
          ctx.globalAlpha *= 0.2;
          ctx.drawImage(sprite, dx, dy, w, h);
          ctx.globalAlpha = enter * (1 - leave);
          ctx.drawImage(sprite, 0, 0, sprite.width * part, sprite.height, dx, dy, w * part, h);
        } else {
          ctx.drawImage(sprite, dx, dy, w, h);
        }
      }
      ctx.globalAlpha = 1;
      return Math.max(1, seen);
    };

    const paintRocket = (t: number): number => {
      const m = art[ACTS.length];
      const fill = ROCKET_PART * ease(clamp((t - 0.18) / 0.55));
      if (!m) return fill;
      const ratio = m[0].width / m[0].height;
      // On a tall screen it stands on its engines, as on the launch pad.
      const tall = H > W;
      const L = tall ? H * 0.86 : room;
      const A = tall ? W : H;
      const w = Math.min(L, A * 0.92 * ratio);
      const h = w / ratio;
      const enter = ease(clamp(t / 0.18));
      const x = -w / 2 - (1 - enter) * L * 0.6;
      const y = -h / 2;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      if (tall) ctx.rotate(-Math.PI / 2);
      const sprite = pick(m, w * dpr);
      ctx.globalAlpha = 0.22 * enter;
      ctx.drawImage(sprite, x, y, w, h);
      ctx.globalAlpha = enter;
      ctx.drawImage(sprite, 0, 0, Math.max(1, sprite.width * fill), sprite.height, x, y, w * fill, h);
      // where the weight runs out
      const gx = x + w * fill;
      const g = ctx.createLinearGradient(0, y - h * 0.35, 0, y + h * 1.35);
      g.addColorStop(0, 'rgba(255,190,120,0)');
      g.addColorStop(0.5, 'rgba(255,214,160,1)');
      g.addColorStop(1, 'rgba(255,190,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - 1, y - h * 0.35, 2, h * 1.7);
      ctx.restore();
      ctx.globalAlpha = 1;
      return fill;
    };

    const paint = (p: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingQuality = 'high';
      let n = ACTS.findIndex((a) => p < a.end);
      if (n < 0) n = ACTS.length;
      const from = n === 0 ? 0 : ACTS[n - 1].end;
      const to = n === ACTS.length ? 1 : ACTS[n].end;
      const t = clamp((p - from) / (to - from));
      if (n < ACTS.length) {
        const a = ACTS[n];
        const exact = TOTAL_KG / a.each;
        const seen = paintAct(n, t);
        const done = t > 0.76 || seen >= Math.floor(exact);
        text(countRef.current, done ? amount(exact) : fmt(seen));
        text(labelRef.current, seen === 1 && !done ? a.label.replace(/s$/, '').replace('buse', 'bus') : a.label);
        text(noteRef.current, a.note);
        // The total itself only climbs once, with the first herd.
        text(kgRef.current, fmt(n > 0 || done ? TOTAL_KG : seen * a.each));
      } else {
        const fill = paintRocket(t);
        text(countRef.current, `${Math.round(fill * 100)}%`);
        text(labelRef.current, 'of a Moon rocket');
        text(noteRef.current, `A Saturn V full of fuel weighs about 2,965 tonnes. ${fmt((ROCKET.kg - TOTAL_KG) / 1000)} tonnes to go.`);
        text(kgRef.current, fmt(TOTAL_KG));
      }
      if (capRef.current) {
        const out = n < ACTS.length ? ease(clamp((t - 0.92) / 0.08)) : 0;
        capRef.current.style.opacity = String(ease(clamp(t / 0.1)) * (1 - out));
      }
    };

    const load = () => {
      if (loaded) return;
      loaded = true;
      [...ACTS, ROCKET].forEach((a, i) => {
        const img = new Image();
        img.src = a.src;
        void img.decode().then(() => {
          art[i] = mips(img);
          last = -1;
        }, () => undefined);
      });
    };

    const tick = () => {
      raf = near ? requestAnimationFrame(tick) : 0;
      const r = el.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
      if (p === last) return;
      last = p;
      paint(p);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near) {
          load();
          if (!raf) raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={root} className="bleed weigh">
      <div className="weigh-stage" aria-hidden="true">
        <div className="weigh-head">
          {header}
          <div className="weigh-kg">
            <span ref={kgRef}>0</span>
            <small>kg</small>
          </div>
        </div>
        <canvas ref={canvasRef} />
        <div ref={capRef} className="weigh-cap">
          <p className="weigh-count">
            <span ref={countRef}>1</span> <span ref={labelRef}>African elephant</span>
          </p>
          <p ref={noteRef} className="weigh-note" />
        </div>
      </div>
    </div>
  );
}

/** The same facts as a plain list: screen readers always, and everyone who asked
 *  their device for less motion. */
export function WeighList() {
  const reduced = useExperience((s) => s.reducedMotion);
  return (
    <div className={reduced ? 'weigh-list' : 'sr-only'}>
      <p className="weigh-kg">
        {fmt(TOTAL_KG)} <small>kg</small>
      </p>
      <p>Lifted since 2022. The same weight as:</p>
      <ul>
        {ACTS.map((a) => (
          <li key={a.src}>
            {reduced && <img src={a.src} alt="" loading="lazy" />}
            <b>{countOf(a)}</b> {a.label} ({a.note})
          </li>
        ))}
        <li>
          {reduced && <img src={ROCKET.src} alt="" loading="lazy" />}
          <b>{Math.round(ROCKET_PART * 100)}%</b> of a Saturn V Moon rocket full of fuel
        </li>
      </ul>
    </div>
  );
}
