// The "world beneath the glass" — an offscreen 2D canvas the ripple shader
// samples as its scene texture.
//
// Two behaviours:
//   • idle  — the hidden objects drift with soft physics (the overture).
//   • dance — on Enter, objects gather into an orbiting ring and DANCE to the
//             live FFT: bass drives the big objects, treble the small ones, a
//             bass onset pops them + throws sparks; monochrome → colour ignite.
//             A `burst` amount blows the ring open at the climax (§12 SC-02A,
//             §16.4). Ported from the canonical `mountBurst` prototype.
//
// Speed: nothing here may blur or rebuild gradients per frame. Every glyph (with
// its glow or contact shadow) is painted ONCE into a small sprite and stamped
// with drawImage; `shadowBlur` on 30 live glyph draws was a third of the dance's
// frame cost. Motion advances in fixed 1/60 s steps (`steps`), so it takes the
// same wall-clock time on a 30, 60 or 144 Hz screen.

import { createHiddenObjects, stepObjects, type HiddenObject } from '@/lib/objects';
import { drawWeighty, drawGlyph } from '@/lib/glyphs';
import { DARK, LIGHT, lerpPalette, type Palette } from '@/theme/palettes';
import { drawSkin, drawCrumb, CRUMBS, type Crumb } from '@/lib/glyphSkins';
import { danceSize, danceSpots, isPortrait, type Spot } from './danceLayout';
import { rgbToCss, rgbToHex, mixHex } from '@/lib/color';

export interface Bands {
  bass: number;
  mid: number;
  treble: number;
  overall: number;
  beat: boolean;
}

export interface SceneState {
  ptr: [number, number];
  ptrOn: number;
  themeMix: number; // 0 = Neon Nightfall, 1 = Golden Daybreak
  reduced: boolean;
  mode: 'idle' | 'dance';
  colorMix: number; // idle ignite (Enter preview)
  bands: Bands;
  burst: number; // 0..1 climax blow-out
  gathering: boolean; // rearranging into the ring, awaiting the first beat
  emphasis: boolean; // count-in (beats 1–3): every object pops + jumps, hard
}

interface DanceState {
  dx: number;
  dy: number;
  dvx: number;
  dvy: number;
  cf: number; // colour-fade 0→1
  pop: number;
  big: boolean;
  hit: number; // 1 on a beat, fades: shows the beat picture and the tilt
  side: number; // the way it leans, left and right in turn
  ph: number;
  spin: number;
}

/** A note, a heart, a star... that an object throws when it jumps. */
interface Flying {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  life: number;
  kind: Crumb;
  col: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
}

/** A pre-painted glyph: `half` is the distance from its centre to its edge. */
interface Sprite {
  canvas: HTMLCanvasElement;
  half: number;
}

const GLOW_STEP = 5; // px between baked glow strengths — too fine to see switch
const GLOW_MAX = 12; // strongest baked glow = GLOW_STEP * GLOW_MAX px
// Ignite colours move through 8 steps in a theme sweep, so a toggle mid-dance
// bakes a handful of sprites instead of a new set every frame.
const sweepStep = (themeMix: number) => Math.round(themeMix * 8) / 8;
const MONO = 'rgba(150,164,196,0.65)';
const MONO_GLOW = 'rgba(150,164,196,0.8)';

function makeSprite(half: number, paint: (ctx: CanvasRenderingContext2D) => void): Sprite {
  const canvas = document.createElement('canvas');
  const h = Math.max(1, Math.ceil(half));
  canvas.width = h * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(h, h);
    paint(ctx);
  }
  return { canvas, half: h };
}

export class SceneBeneath {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  readonly objects: HiddenObject[] = createHiddenObjects();
  private dance: DanceState[];
  private spots: Spot[] = [];
  private flying: Flying[] = [];
  private beats = 0;
  private sparks: Spark[] = [];
  private danceInit = false;
  /** 1 = hold dead-still (gather + count-in beats 1–3, so the beat jumps are the
   *  ONLY motion); eases to 0 from beat 4 as the continuous groove takes over. */
  private calm = 1;
  private sw = 2;
  private sh = 2;
  private readonly sprites = new Map<string, Sprite>();
  private backdrop: { theme: Palette; canvas: HTMLCanvasElement } | null = null;
  private warmIndex = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('SceneBeneath: 2D context unavailable');
    this.ctx = ctx;
    this.dance = this.objects.map((o, i) => ({
      dx: 0,
      dy: 0,
      dvx: 0,
      dvy: 0,
      cf: 0,
      pop: 0,
      big: o.scl >= 1.0,
      hit: 0,
      side: i % 2 ? 1 : -1,
      ph: o.ph,
      spin: o.spin,
    }));
    this.resize(1280, 720);
  }

  resize(viewW: number, viewH: number): void {
    this.sw = Math.min(860, Math.round(viewW * 1.15));
    this.sh = Math.max(2, Math.round((this.sw * viewH) / Math.max(1, viewW)));
    this.canvas.width = this.sw;
    this.canvas.height = this.sh;
    this.spots = danceSpots(
      this.objects.map((o, i) => ({ big: this.dance[i].big, hx: o.hx, hy: o.hy })),
      this.sw,
      this.sh,
      viewH < 560 ? (165 * this.sw) / viewW : 0,
    );
    this.release(); // sprites are baked for one canvas size
  }

  /** Drop every baked sprite (canvas resized, or the glass has dissolved). */
  release(): void {
    this.sprites.clear();
    this.backdrop = null;
    this.warmIndex = 0;
  }

  /** Advance by `steps` fixed 1/60 s ticks, then paint once. */
  step(steps: number, time: number, s: SceneState): void {
    const P = lerpPalette(s.themeMix);
    if (s.mode === 'idle') {
      this.danceInit = false;
      this.calm = 1;
      this.sparks.length = 0;
      this.flying.length = 0;
      for (let n = 0; n < steps; n++) {
        stepObjects(this.objects, 1 / 60, time, s.ptr, s.ptrOn, s.reduced);
      }
      this.paintIdleBackground(P);
      this.paintIdle(time, s.colorMix, s.themeMix, P);
      this.warmDanceSprites(s.themeMix);
    } else {
      // Hold dead-still through gather + count-in; groove eases in from beat 4.
      for (let n = 0; n < steps; n++) {
        this.calm += ((s.gathering || s.emphasis ? 1 : 0) - this.calm) * 0.08;
      }
      this.paintBackground(this.ctx, P, s.bands.overall * (1 - this.calm * 0.6));
      this.paintDance(steps, time, s);
    }
  }

  // ---- sprites ----------------------------------------------------------

  /** Glyph size the dance sprites are baked at (they are scaled when stamped). */
  private danceRef(big: boolean): number {
    return Math.min(this.sw, this.sh) * danceSize(big, isPortrait(this.sw, this.sh)) * 1.25;
  }

  private danceSprite(type: string, big: boolean, col: string, glow: string, level: number): Sprite {
    const key = `d|${type}|${big ? 1 : 0}|${col}|${level}`;
    let sp = this.sprites.get(key);
    if (!sp) {
      const size = this.danceRef(big);
      const blur = level * GLOW_STEP;
      sp = makeSprite(size * 0.9 + blur * 1.1, (c) => {
        c.shadowColor = glow;
        c.shadowBlur = blur;
        drawGlyph(c, type, size, col, size * 0.11);
      });
      this.sprites.set(key, sp);
    }
    return sp;
  }

  /** The coloured coat with its details; a second one for the beat. */
  private skinSprite(type: HiddenObject['type'], big: boolean, col: string, hit: boolean): Sprite {
    const key = `k|${type}|${col}|${hit ? 1 : 0}`;
    let sp = this.sprites.get(key);
    if (!sp) {
      const size = this.danceRef(big);
      sp = makeSprite(size * 0.78, (c) => drawSkin(c, type, size, col, hit));
      this.sprites.set(key, sp);
    }
    return sp;
  }

  /** Bake one dance sprite per idle frame, so Enter never pays for them all. */
  private warmDanceSprites(themeMix: number): void {
    const n = this.objects.length;
    const total = n * (GLOW_MAX + 2);
    if (this.warmIndex >= total || (themeMix > 0 && themeMix < 1)) return;
    const i = this.warmIndex++;
    const o = this.objects[i % n];
    const big = this.dance[i % n].big;
    const level = Math.floor(i / n);
    if (level === 0) {
      for (const l of [1, 2]) this.danceSprite(o.type, big, MONO, MONO_GLOW, l);
    } else if (level === 1) {
      const accent = mixHex(o.neon, o.candy, themeMix);
      for (const hit of [false, true]) this.skinSprite(o.type, big, accent, hit);
    } else {
      const accent = mixHex(o.neon, o.candy, themeMix);
      this.danceSprite(o.type, big, accent, accent, level - 1);
    }
  }

  // ---- painters ---------------------------------------------------------

  /** At rest the backdrop never changes, so it is painted once per theme. */
  private paintIdleBackground(P: Palette): void {
    if (P !== DARK && P !== LIGHT) {
      this.paintBackground(this.ctx, P, 0); // mid theme sweep
      return;
    }
    if (this.backdrop?.theme !== P) {
      const canvas = document.createElement('canvas');
      canvas.width = this.sw;
      canvas.height = this.sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      this.paintBackground(ctx, P, 0);
      this.backdrop = { theme: P, canvas };
    }
    this.ctx.drawImage(this.backdrop.canvas, 0, 0);
  }

  private paintBackground(ctx: CanvasRenderingContext2D, P: Palette, energy: number): void {
    const { sw, sh } = this;
    const g = ctx.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0, rgbToCss(P.bg[0]));
    g.addColorStop(0.55, rgbToCss(P.bg[1]));
    g.addColorStop(1, rgbToCss(P.bg[2]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, sw, sh);

    const r = Math.max(sw, sh) * 0.42;
    for (const bl of P.glow) {
      const x = bl.x * sw;
      const y = bl.y * sh;
      const [rr, gg, bb] = bl.rgb;
      const a = Math.min(1, bl.a * (1 + energy * 0.6));
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${rr | 0},${gg | 0},${bb | 0},${a})`);
      rg.addColorStop(1, `rgba(${rr | 0},${gg | 0},${bb | 0},0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  private paintIdle(time: number, colorMix: number, themeMix: number, P: Palette): void {
    const { ctx, sw, sh } = this;
    const light = themeMix > 0.5;
    const baseHex = rgbToHex(P.base);
    const S = Math.min(sw, sh);
    // Sprites only once the theme has settled and nothing is igniting; the short
    // sweep between worlds changes colour every frame, so it paints live.
    const settled = (P === DARK || P === LIGHT) && colorMix === 0;
    for (const o of this.objects) {
      const size = S * 0.13 * o.scl;
      const rot = o.rot + Math.sin(time * 0.5 + o.ph) * 0.05;
      if (settled) {
        const key = `i|${o.type}|${o.scl}|${light ? 1 : 0}`;
        let sp = this.sprites.get(key);
        if (!sp) {
          // Baked at 2× so the slow tilt stays crisp.
          sp = makeSprite(size * 2 * 0.95, (c) =>
            drawWeighty(c, o.type, 0, 0, size * 2, 0, baseHex, baseHex, 0, light),
          );
          this.sprites.set(key, sp);
        }
        ctx.save();
        ctx.translate(o.x * sw, o.y * sh);
        ctx.rotate(rot);
        ctx.drawImage(sp.canvas, -sp.half / 2, -sp.half / 2, sp.half, sp.half);
        ctx.restore();
        continue;
      }
      const accent = mixHex(o.neon, o.candy, themeMix);
      drawWeighty(ctx, o.type, o.x * sw, o.y * sh, size, rot, baseHex, accent, colorMix, light);
    }
  }

  private paintDance(steps: number, time: number, s: SceneState): void {
    const { ctx, sw, sh } = this;
    const CX = sw / 2;
    const CY = sh / 2;
    const base = Math.min(sw, sh);
    const { bass, treble, overall, beat } = s.bands;
    const burst = s.burst;
    const portrait = isPortrait(sw, sh);

    // Seed dance positions from the objects' current idle spots (continuity).
    if (!this.danceInit) {
      for (let i = 0; i < this.objects.length; i++) {
        const d = this.dance[i];
        d.dx = this.objects[i].x * sw;
        d.dy = this.objects[i].y * sh;
        d.dvx = 0;
        d.dvy = 0;
      }
      this.danceInit = true;
    }

    if (beat) this.onBeat(CX, CY, base, s.themeMix, s.emphasis);

    for (let i = 0; i < this.objects.length; i++) {
      const o = this.objects[i];
      const d = this.dance[i];
      const band = d.big ? bass : treble;

      // Orbiting ring target — burst blows the radius open and scatters.
      // `live` gates ALL continuous motion (ring breathing, bob, spin, FFT
      // scale) — 0 during gather/count-in so the beat jumps are the only move.
      const live = 1 - this.calm;
      // Its own place (danceLayout): clear of the others even at the top of a jump.
      const spot = this.spots[i];
      let tx: number;
      let ty: number;
      if (portrait) {
        tx = CX + spot.x * (1 + burst * 0.9);
        ty = CY + spot.y * (1 + burst * 2.0);
      } else {
        const wide = (1 + burst * 3.4) * (1 + 0.04 * Math.sin(time * 0.5 + d.ph) * live);
        tx = CX + spot.x * wide;
        ty = CY + spot.y * wide;
      }
      // Fast, hard-damped spring while gathering: formation completes in ~0.55s
      // and the ringing dies, leaving a true dead-still hold before beat 1.
      const k = s.gathering ? 0.14 : 0.024 + burst * 0.03;
      const damp = s.gathering ? 0.8 : 0.86;
      for (let n = 0; n < steps; n++) {
        d.dvx = (d.dvx + (tx - d.dx) * k) * damp;
        d.dvy = (d.dvy + (ty - d.dy) * k) * damp;
        d.dx += d.dvx;
        d.dy += d.dvy;
        if (s.gathering) {
          // Deadband: once home and slow, pin to stillness — the held breath.
          const err = Math.hypot(tx - d.dx, ty - d.dy);
          const spd = Math.hypot(d.dvx, d.dvy);
          if (err < base * 0.004 && spd < base * 0.002) {
            d.dvx *= 0.5;
            d.dvy *= 0.5;
            d.dx += (tx - d.dx) * 0.2;
            d.dy += (ty - d.dy) * 0.2;
          }
        }
        d.cf += (1 - d.cf) * 0.08;
        d.pop *= 0.9;
        d.hit *= 0.94;
        o.rot += (d.spin * 0.02 + band * 0.03) * live;
      }

      const bob = Math.sin(time * (d.big ? 2.2 : 3.4) + d.ph) * base * 0.012 * (0.5 + overall) * live;
      const size =
        base *
        danceSize(d.big, portrait) *
        (1 + band * 0.5 * (0.25 + 0.75 * live) + d.pop * 0.45 + burst * 1.6);
      const accent = mixHex(o.neon, o.candy, sweepStep(s.themeMix));

      ctx.save();
      ctx.translate(d.dx, d.dy + bob);
      ctx.rotate(o.rot * 0.15 + d.side * d.hit * 0.2);
      // Squash & stretch on the pop — the jump reads as a real bounce.
      if (d.pop > 0.02) ctx.scale(1 - d.pop * 0.08, 1 + d.pop * 0.2);
      const k2 = size / this.danceRef(d.big);
      const stamp = (col: string, glow: string, blur: number, alpha: number) => {
        // Glow is in screen px, so undo the stamp's scale when picking a sprite.
        const level = Math.max(1, Math.min(GLOW_MAX, Math.round(blur / k2 / GLOW_STEP)));
        const sp = this.danceSprite(o.type, d.big, col, glow, level);
        const h = sp.half * k2;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sp.canvas, -h, -h, h * 2, h * 2);
      };
      // Monochrome underlay, fading out as colour ignites
      stamp(MONO, MONO_GLOW, 6, 1 - d.cf * 0.9);
      // Colour layer, glowing on the beat
      stamp(accent, accent, 12 + band * 22 + d.pop * 18, d.cf);
      const skin = this.skinSprite(o.type, d.big, accent, d.hit > 0.45);
      const h = skin.half * k2;
      ctx.drawImage(skin.canvas, -h, -h, h * 2, h * 2);
      ctx.restore();
    }

    this.updateFlying(steps, base);

    this.updateSparks(steps, base);
  }

  private onBeat(CX: number, CY: number, base: number, themeMix: number, strong: boolean): void {
    // Count-in beats (1–3): EVERY object pops hard and hops upward so the first
    // beats of the track are unmistakably choreographed. After that, only the
    // big objects pop (bass) — the treble keeps the small ones alive.
    for (const d of this.dance) {
      if (strong) {
        d.pop = Math.min(2.0, d.pop + 1.5);
        d.dvy -= base * (0.02 + Math.random() * 0.008); // the jump — ~110px hop
      } else if (d.big) {
        d.pop = Math.min(1.6, d.pop + 0.95);
      }
    }
    this.trick(base, themeMix, strong);
    const nSparks = strong ? 20 : 12;
    for (let i = 0; i < nSparks; i++) {
      const a = Math.random() * 6.28;
      const sp = (1.4 + Math.random() * 2.8) * base * 0.006;
      const o = this.objects[(Math.random() * this.objects.length) | 0];
      this.sparks.push({
        x: CX,
        y: CY,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 1,
        col: mixHex(o.neon, o.candy, sweepStep(themeMix)),
      });
    }
  }

  /** The little extra on a beat: everyone leans the other way, shows its beat picture
   *  and throws something. Looks only; the jump itself is in onBeat. */
  private trick(base: number, themeMix: number, strong: boolean): void {
    this.beats++;
    this.dance.forEach((d, i) => {
      if (d.hit < 0.5) d.side = -d.side;
      d.hit = 1;
      if (this.flying.length > 44 || !(strong || (i + this.beats) % 3 === 0)) return;
      const o = this.objects[i];
      const away = (Math.random() - 0.5) * 1.7;
      const v = base * (0.007 + Math.random() * 0.004);
      this.flying.push({
        x: d.dx,
        y: d.dy - base * 0.03,
        vx: Math.sin(away) * v,
        vy: -Math.cos(away) * v,
        turn: away,
        life: 1,
        kind: CRUMBS[o.type],
        col: mixHex(mixHex(o.neon, o.candy, sweepStep(themeMix)), themeMix > 0.5 ? '#000000' : '#ffffff', themeMix > 0.5 ? 0.12 : 0.35),
      });
    });
  }

  private updateFlying(steps: number, base: number): void {
    const { ctx } = this;
    const R = base * 0.018;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      for (let n = 0; n < steps; n++) {
        f.x += f.vx;
        f.y += f.vy;
        f.vx *= 0.97;
        f.vy = f.vy * 0.97 + base * 0.00012;
        f.life -= 0.022;
      }
      if (f.life <= 0) {
        this.flying.splice(i, 1);
        continue;
      }
      const key = `f|${f.kind}|${f.col}`;
      let sp = this.sprites.get(key);
      if (!sp) {
        sp = makeSprite(R * 1.6, (c) => drawCrumb(c, f.kind, R, f.col));
        this.sprites.set(key, sp);
      }
      const h = sp.half * (0.6 + 0.4 * Math.min(1, (1 - f.life) * 6));
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.8);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn * 0.5);
      ctx.drawImage(sp.canvas, -h, -h, h * 2, h * 2);
      ctx.restore();
    }
  }

  private updateSparks(steps: number, base: number): void {
    const { ctx } = this;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      for (let n = 0; n < steps; n++) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += base * 0.0006;
        s.life -= 0.02;
      }
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      const key = `s|${s.col}`;
      let sp = this.sprites.get(key);
      const R = base * 0.006 + 1; // radius at birth
      if (!sp) {
        sp = makeSprite(R + 12, (c) => {
          c.fillStyle = s.col;
          c.shadowColor = s.col;
          c.shadowBlur = 10;
          c.beginPath();
          c.arc(0, 0, R, 0, 6.28);
          c.fill();
        });
        this.sprites.set(key, sp);
      }
      const h = (sp.half * (base * 0.006 * s.life + 1)) / R;
      ctx.globalAlpha = s.life;
      ctx.drawImage(sp.canvas, s.x - h, s.y - h, h * 2, h * 2);
      ctx.globalAlpha = 1;
    }
  }
}
