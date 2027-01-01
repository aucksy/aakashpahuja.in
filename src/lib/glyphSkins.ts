// The coloured coat of the dancing objects: light from above, real details, and a
// second picture for the moment of the beat (the laptop smiles, the rocket fires).
// Painted once per object into a sprite; nothing here runs every frame.

import { mixHex } from '@/lib/color';
import { drawGlyph, rr, type GlyphType } from '@/lib/glyphs';

type Ctx = CanvasRenderingContext2D;

const INK = '#0b0e1c';
const SUN = '#ffd166';
const ROSE = '#ff5d8f';
const MINT = '#4ff0c0';
const SKY = '#7cc4ff';

export type Crumb = 'note' | 'plus' | 'heart' | 'star' | 'dot';

/** What flies off an object when it jumps. */
export const CRUMBS: Record<GlyphType, Crumb> = {
  dumbbell: 'dot',
  guitar: 'note',
  controller: 'plus',
  mug: 'heart',
  sneaker: 'star',
  pizza: 'dot',
  mic: 'note',
  laptop: 'plus',
  headphones: 'note',
  watch: 'star',
  code: 'plus',
  note: 'note',
  phone: 'heart',
  rocket: 'star',
  vinyl: 'note',
  coffee: 'heart',
};

function heart(c: Ctx, x: number, y: number, s: number) {
  c.beginPath();
  c.moveTo(x, y + s * 0.5);
  c.bezierCurveTo(x - s * 0.95, y - s * 0.1, x - s * 0.42, y - s * 0.72, x, y - s * 0.22);
  c.bezierCurveTo(x + s * 0.42, y - s * 0.72, x + s * 0.95, y - s * 0.1, x, y + s * 0.5);
  c.fill();
}

function star(c: Ctx, x: number, y: number, s: number) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? s * 0.34 : s;
    const a = (i / 8) * Math.PI * 2;
    c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r);
  }
  c.closePath();
  c.fill();
}

export function drawCrumb(c: Ctx, kind: Crumb, s: number, col: string) {
  c.fillStyle = col;
  c.strokeStyle = col;
  if (kind === 'heart') heart(c, 0, 0, s);
  else if (kind === 'star') star(c, 0, 0, s);
  else if (kind === 'note') drawGlyph(c, 'note', s * 2.5, col, s * 0.36);
  else if (kind === 'plus') {
    c.lineWidth = s * 0.55;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-s * 0.7, 0);
    c.lineTo(s * 0.7, 0);
    c.moveTo(0, -s * 0.7);
    c.lineTo(0, s * 0.7);
    c.stroke();
  } else {
    c.beginPath();
    c.arc(0, 0, s * 0.55, 0, 6.28);
    c.fill();
  }
}

/** `hit`: the picture on the beat. `a` is the size of the object. */
export function drawSkin(c: Ctx, type: GlyphType, a: number, accent: string, hit: boolean) {
  const pale = mixHex(accent, '#ffffff', 0.72);
  const deep = mixHex(accent, '#000000', 0.42);
  const body = c.createLinearGradient(0, -a * 0.45, 0, a * 0.42);
  body.addColorStop(0, mixHex(accent, '#ffffff', 0.5));
  body.addColorStop(0.45, accent);
  body.addColorStop(1, mixHex(accent, '#000000', 0.3));
  drawGlyph(c, type, a, body, a * 0.11);

  const box = (x: number, y: number, w: number, h: number, r: number, col: string) => {
    c.fillStyle = col;
    rr(c, x * a, y * a, w * a, h * a, r * a);
    c.fill();
  };
  const dot = (x: number, y: number, r: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x * a, y * a, r * a, 0, 6.28);
    c.fill();
  };
  const line = (col: string, w: number, ...p: number[]) => {
    c.strokeStyle = col;
    c.lineWidth = w * a;
    c.beginPath();
    c.moveTo(p[0] * a, p[1] * a);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * a, p[i + 1] * a);
    c.stroke();
  };
  const arc = (col: string, w: number, x: number, y: number, r: number, from: number, to: number) => {
    c.strokeStyle = col;
    c.lineWidth = w * a;
    c.beginPath();
    c.arc(x * a, y * a, r * a, from, to);
    c.stroke();
  };
  c.lineCap = 'round';
  c.lineJoin = 'round';

  switch (type) {
    case 'dumbbell':
      for (const g of [-1, 1]) {
        box(g * 0.33 - 0.035, -0.19, 0.03, 0.38, 0.015, pale);
        if (hit) box(g * 0.59 - 0.04, -0.1, 0.08, 0.2, 0.03, SUN); // one more plate
      }
      line(deep, 0.035, -0.12, 0, 0.12, 0);
      break;
    case 'guitar':
      dot(-0.1, 0.16, 0.075, INK);
      line(deep, 0.05, -0.25, 0.21, -0.17, 0.3);
      for (const o of [-0.022, 0.022]) {
        c.strokeStyle = '#fff6e0';
        c.lineWidth = a * 0.018;
        c.beginPath();
        c.moveTo((-0.2 + o) * a, (0.25 + o) * a);
        c.quadraticCurveTo((0.06 + o + (hit ? o * 5 : 0)) * a, (-0.03 + o + (hit ? o * 5 : 0)) * a, (0.33 + o) * a, (-0.33 + o) * a);
        c.stroke();
      }
      break;
    case 'controller':
      line('#ffffff', 0.05, -0.245, -0.055, -0.245, 0.055);
      line('#ffffff', 0.05, -0.3, 0, -0.19, 0);
      dot(0.16, 0, hit ? 0.062 : 0.045, SUN);
      dot(0.32, 0, hit ? 0.062 : 0.045, ROSE);
      dot(0.24, -0.075, hit ? 0.062 : 0.045, MINT);
      dot(0.24, 0.075, hit ? 0.062 : 0.045, '#ffffff');
      if (hit) for (const g of [-1, 1]) arc(pale, 0.045, 0, 0, 0.56, g < 0 ? 2.75 : -0.4, g < 0 ? 3.55 : 0.4);
      break;
    case 'mug':
      c.fillStyle = '#ffffff';
      heart(c, -0.05 * a, 0.02 * a, (hit ? 0.19 : 0.13) * a);
      for (const x of hit ? [-0.15, -0.03, 0.09] : [-0.1, 0.04]) {
        c.strokeStyle = '#ffffff';
        c.lineWidth = a * 0.05;
        c.beginPath();
        c.moveTo(x * a, -0.34 * a);
        c.quadraticCurveTo((x + 0.1) * a, -0.42 * a, (x + 0.02) * a, (hit ? -0.6 : -0.5) * a);
        c.stroke();
      }
      break;
    case 'sneaker':
      box(-0.42, 0.17, 0.88, 0.1, 0.04, '#ffffff');
      for (const x of [-0.12, 0, 0.12]) line('#ffffff', 0.045, x, -0.1, x + 0.06, 0.02);
      dot(-0.28, 0.05, 0.05, SUN);
      if (hit) for (const y of [-0.04, 0.08, 0.2]) line(pale, 0.045, -0.64, y, -0.5, y);
      break;
    case 'pizza':
      c.fillStyle = body; // plain cheese over the old dark dots
      c.beginPath();
      c.moveTo(0, -a * 0.38);
      c.lineTo(a * 0.28, a * 0.28);
      c.lineTo(-a * 0.28, a * 0.28);
      c.fill();
      box(-0.33, 0.22, 0.66, 0.12, 0.06, '#c4743a');
      for (const [x, y] of [[0, -0.1], [-0.1, 0.11], [0.11, 0.09]]) dot(x, y, hit ? 0.072 : 0.056, '#e5484d');
      if (hit) for (const [x, l] of [[-0.18, 0.46], [0.02, 0.54], [0.2, 0.44]]) line('#ffe08a', 0.07, x, 0.34, x, l);
      break;
    case 'mic':
      for (const y of [-0.26, -0.17, -0.08]) line(deep, 0.03, -0.09, y, 0.09, y);
      line(pale, 0.035, -0.07, -0.28, -0.07, -0.02);
      if (hit)
        for (const g of [0, Math.PI]) {
          arc(pale, 0.045, 0, -0.15, 0.32, g - 0.6, g + 0.6);
          arc(accent, 0.04, 0, -0.15, 0.46, g - 0.55, g + 0.55);
        }
      break;
    case 'laptop':
      if (hit) {
        box(-0.25, -0.27, 0.5, 0.3, 0.03, '#f2fffd');
        for (const x of [-0.1, 0.1]) dot(x, -0.18, 0.036, INK);
        arc(INK, 0.04, 0, -0.14, 0.11, 0.6, 2.54);
      } else {
        line(MINT, 0.035, -0.19, -0.19, -0.04, -0.19);
        line(ROSE, 0.035, 0.03, -0.19, 0.14, -0.19);
        line(SUN, 0.035, -0.13, -0.12, 0.08, -0.12);
        line(SKY, 0.035, -0.19, -0.05, 0, -0.05);
      }
      break;
    case 'headphones':
      for (const g of [-1, 1]) {
        box(g * 0.35 - 0.035, 0.03, 0.07, 0.22, 0.03, INK);
        if (hit) arc(pale, 0.045, g * 0.44, 0.14, 0.16, g > 0 ? -0.8 : Math.PI - 0.8, g > 0 ? 0.8 : Math.PI + 0.8);
      }
      break;
    case 'watch': {
      dot(0, 0, 0.23, INK);
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * 6.283;
        dot(Math.sin(t) * 0.19, -Math.cos(t) * 0.19, i % 3 ? 0.011 : 0.022, hit ? SUN : pale);
      }
      const m = hit ? 2.1 : -1.05;
      const hr = hit ? 0.35 : 1.05;
      line('#ffffff', 0.04, 0, 0, Math.sin(m) * 0.15, -Math.cos(m) * 0.15);
      line(ROSE, 0.045, 0, 0, Math.sin(hr) * 0.1, -Math.cos(hr) * 0.1);
      break;
    }
    case 'rocket':
      c.save();
      c.rotate(0.5);
      if (hit) {
        c.fillStyle = '#ff8a3c';
        c.beginPath();
        c.ellipse(0, a * 0.42, a * 0.11, a * 0.24, 0, 0, 6.28);
        c.fill();
        c.fillStyle = '#fff0a8';
        c.beginPath();
        c.ellipse(0, a * 0.36, a * 0.055, a * 0.13, 0, 0, 6.28);
        c.fill();
      }
      dot(0, -0.1, 0.085, '#ffffff');
      dot(0, -0.1, 0.055, SKY);
      box(-0.12, 0.13, 0.24, 0.05, 0.02, deep);
      c.restore();
      break;
    case 'note':
      dot(-0.2, 0.23, 0.035, '#ffffff');
      if (hit) {
        c.fillStyle = SUN;
        star(c, 0.3 * a, -0.34 * a, 0.14 * a);
        star(c, -0.36 * a, -0.06 * a, 0.1 * a);
      }
      break;
    case 'phone':
      [SUN, ROSE, MINT, SKY, '#ffffff', accent].forEach((col, i) => {
        const s = hit ? 0.115 : 0.09;
        box((i % 2 ? 0.07 : -0.07) - s / 2, -0.2 + Math.floor(i / 2) * 0.15 - s / 2, s, s, 0.025, col);
      });
      break;
    case 'code':
      line('#ffffff', 0.11, 0.06, -0.3, -0.06, 0.3);
      if (hit) line(SUN, 0.09, 0.24, 0.42, 0.44, 0.42);
      break;
    case 'vinyl': {
      dot(0, 0, 0.37, '#12141f');
      for (const r of [0.31, 0.25, 0.19]) arc('rgba(255,255,255,0.16)', 0.014, 0, 0, r, 0, 6.28);
      const t = hit ? 0.9 : -0.5;
      for (const g of [0, Math.PI]) arc('rgba(255,255,255,0.62)', 0.05, 0, 0, 0.27, t + g - 0.3, t + g + 0.3);
      dot(0, 0, 0.13, accent);
      dot(0, 0, 0.032, '#ffffff');
      break;
    }
  }
}
