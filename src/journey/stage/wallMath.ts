// The wall of watch faces, as the Dialed app draws it: a honeycomb without an
// end, bent like a lens so the middle is large and the rim is tiny. Ported from
// the app's WallScreen.kt (Lens, Tiles). Distances are in cells: two neighbours
// are 1 apart.

export interface P {
  x: number;
  y: number;
}
const POP = 0.3; // how much larger the chosen face stands
const mod = (a: number, n: number) => ((a % n) + n) % n;
const at = (q: number, r: number): P => ({ x: q + r / 2, y: r * 0.8660254 });

/** `count` places that tile the plane: walk over the edge and the first ones come again. */
export class Tiles {
  readonly spots: P[] = [];
  private a: P = { x: 1, y: 0 };
  private b: P = { x: 1, y: 0 };
  constructor(count: number, private readonly shape: number) {
    let best = -1;
    let across = 1;
    let down = 1;
    let slip = 0;
    for (let rows = 1; rows <= count; rows++) {
      if (count % rows) continue;
      for (let s = 0; s < count / rows; s++) {
        let u = at(count / rows, 0);
        let v = at(s, rows);
        for (;;) {
          if (this.far(v) < this.far(u)) [u, v] = [v, u];
          const n = Math.round(((u.x * v.x) / (shape * shape) + u.y * v.y) / this.far(u));
          if (!n) break;
          const w = { x: v.x - u.x * n, y: v.y - u.y * n };
          if (this.far(w) >= this.far(v)) break;
          v = w;
        }
        if (this.far(u) > best + 1e-4) {
          best = this.far(u);
          across = count / rows;
          down = rows;
          slip = s;
          this.a = u;
          this.b = v;
        }
      }
    }
    const seen = new Set<number>();
    const add = (q: number, r: number) => {
      const k = Math.floor(r / down);
      const id = (r - k * down) * across + mod(q - k * slip, across);
      if (this.spots.length < count && !seen.has(id)) {
        seen.add(id);
        this.spots.push(at(q, r));
      }
    };
    add(0, 0);
    const sides = [[0, -1], [-1, 0], [-1, 1], [0, 1], [1, 0], [1, -1]];
    for (let ring = 1; this.spots.length < count; ring++) {
      let q = ring;
      let r = 0;
      for (const [dq, dr] of sides) {
        for (let i = 0; i < ring; i++) {
          add(q, r);
          q += dq;
          r += dr;
        }
      }
    }
  }
  private far(d: P): number {
    return (d.x / this.shape) ** 2 + d.y * d.y;
  }
  /** The same way, to the nearest copy of that place. */
  near(d: P): P {
    const { a, b } = this;
    const whole = a.x * b.y - a.y * b.x;
    const m = Math.round((d.x * b.y - d.y * b.x) / whole);
    const n = Math.round((a.x * d.y - a.y * d.x) / whole);
    const mid = { x: d.x - a.x * m - b.x * n, y: d.y - a.y * m - b.y * n };
    let best = mid;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const t = { x: mid.x + a.x * i + b.x * j, y: mid.y + a.y * i + b.y * j };
        if (this.far(t) < this.far(best)) best = t;
      }
    }
    return best;
  }
  /** How far away the same face is, at least, in lens widths. */
  round(wide: number, high: number): number {
    const { a, b } = this;
    return Math.min(...[a, b, { x: a.x + b.x, y: a.y + b.y }, { x: a.x - b.x, y: a.y - b.y }].map((p) => Math.hypot(p.x / wide, p.y / high)));
  }
}

export class Lens {
  private readonly brim: number;
  constructor(private readonly wide: number, private readonly high: number, tiles: Tiles) {
    this.brim = tiles.round(wide, high) / 2;
  }
  private rho(d: P): number {
    return Math.hypot(d.x / this.wide, d.y / this.high);
  }
  private chosen(d: P): number {
    return Math.exp(-(d.x * d.x + d.y * d.y) / 0.22);
  }
  size(d: P): number {
    const p = this.rho(d);
    return Math.exp(-p) * Math.max(0, Math.min(1, (this.brim - p) / (0.12 * this.brim))) * (1 + POP * this.chosen(d));
  }
  place(d: P): P {
    const p = this.rho(d);
    if (p < 1e-4) return d;
    const k = (1 - Math.exp(-p)) / p + (POP * 0.42 * (1 - this.chosen(d))) / Math.hypot(d.x, d.y);
    return { x: d.x * k, y: d.y * k };
  }
}
