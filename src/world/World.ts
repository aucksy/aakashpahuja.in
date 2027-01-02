import { makeSeeds, makeShape, TUNNEL, type ShapeName } from './shapes';
import { FRAG, SKY_FRAG, SKY_VERT, VERT } from './glsl';

// The world behind the page: a sky and one swarm of lights, drawn straight with WebGL.
// It took the place of two looping films (5 MB, and a video decoder that never slept).

type V3 = [number, number, number];
type V4 = [number, number, number, number];

interface Stop {
  shape: ShapeName;
  /** x in parts of the half width, y and z in half heights, size */
  wide: V4;
  tall: V4;
  /** sea, corridor, rising, ball */
  is: V4;
  /** strength of the light, size of a dot */
  look: [number, number];
  /** the colour of the light here, by night and by day */
  night: V3;
  day: V3;
  /** how much of a planet stands here (the ball of the sky), and how wide its air glows */
  rim?: [number, number];
  /** strength of a glowing heart */
  core?: number;
  turn: (t: number) => V3;
}

const hex = (n: number): V3 => [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const BALL: V4 = [0, 0, 0, 1];
const WAY: V4 = [0, 1, 0, 0];
const AIR: V4 = [0, 0, 0, 0];

/** One for each place on the page, in order (see `places` in WorldBackdrop). */
export const STOPS: Stop[] = [
  { shape: 'galaxy', wide: [0.4, 0.1, 0, 1.75], tall: [0.05, 0.02, 0, 1.2], is: AIR, look: [0.95, 1.1], core: 1, night: hex(0x3fb8d8), day: hex(0xff9a7a), turn: (t) => [1.02, t * 0.07, -0.34] },
  { shape: 'sea', wide: [0, -0.16, 0, 1], tall: [0, -0.2, 0, 1], is: [1, 0, 0, 0], look: [1.3, 1.15], night: hex(0xd8508f), day: hex(0xffb070), turn: () => [0, 0, 0] },
  { shape: 'hall', wide: [0, 0, 0, 1], tall: [0, 0, 0, 0.8], is: WAY, look: [1.9, 1.5], night: hex(0x6f63f2), day: hex(0x9b86f0), turn: (t) => [0, 0, t * 0.03] },
  { shape: 'globe', wide: [0.6, 0.02, -0.2, 1.12], tall: [0.42, 0.34, -0.2, 0.66], is: BALL, look: [1.15, 0.95], rim: [1, 7], night: hex(0x3b78ff), day: hex(0x6f9be0), turn: (t) => [0.3, 0.2 + 0.75 * Math.sin(t * 0.11), 0.1] },
  { shape: 'tube', wide: [0, 0, 0, 1], tall: [0, 0, 0, 0.72], is: WAY, look: [1.8, 1.6], night: hex(0xff6a55), day: hex(0xff8f6a), turn: (t) => [0, 0, t * 0.05] },
  { shape: 'embers', wide: [0, 0, 0, 1], tall: [0, 0, 0, 1], is: [0, 0, 1, 0], look: [1, 1.25], night: hex(0x8b5bf7), day: hex(0xc79af0), turn: () => [0, 0, 0] },
  { shape: 'edge', wide: [0, -6.5, -3, 4.7], tall: [0, -6.45, -3, 4.7], is: AIR, look: [1.25, 1.3], rim: [1, 3.4], night: hex(0xff5f8a), day: hex(0xffa27a), turn: (t) => [0, t * 0.025, 0] },
];

const START: Stop = { ...STOPS[0], shape: 'ring', wide: [0, 0, 0, 0.25], tall: [0, 0, 0, 0.25], look: [1, 0.9], core: 0, turn: (t) => [0, 0, t * 0.5] };

const NIGHT: V3[] = [[0.36, 0.9, 0.88], [0.55, 0.48, 0.97], [1, 0.42, 0.7]];
const DAY: V3[] = [[0.97, 0.47, 0.45], [0.99, 0.7, 0.34], [0.97, 0.58, 0.72]];

function spin([x, y, z]: V3): Float32Array {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // Rz * Rx * Ry, column by column
  return new Float32Array([e * c - f * b * d, f * c + e * b * d, -a * d, -f * a, e * a, b, e * d + f * b * c, f * d - e * b * c, a * c]);
}

export interface Look {
  time: number;
  /** 0..1: out of the sound circle into the first shape */
  enter: number;
  /** 0..STOPS.length-1, which shape */
  flow: number;
  day: number;
  beat: number;
  burst: number;
  travel: number;
  way: number;
  ptr: V3;
}

export class World {
  private gl: WebGLRenderingContext;
  private sky!: WebGLProgram;
  private dots!: WebGLProgram;
  private at = new Map<string, WebGLUniformLocation | null>();
  private shapes = new Map<ShapeName, WebGLBuffer>();
  private seeds!: WebGLBuffer;
  private quad!: WebGLBuffer;
  private count: number;
  private share = 1; // part of the lights that is drawn, for slow machines
  private aspect = 1;
  private half = 400; // half the height of the window, css px
  private dpr = 1;

  private constructor(private canvas: HTMLCanvasElement, count: number) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL for the world');
    this.gl = gl;
    this.count = count;
  }

  /** Builds it in small steps, so it never stops the page for long. */
  static async build(canvas: HTMLCanvasElement, count: number, rest: () => Promise<void>): Promise<World> {
    const w = new World(canvas, count);
    const { gl } = w;
    const wait = gl.getExtension('KHR_parallel_shader_compile');
    const programs = [[SKY_VERT, SKY_FRAG], [VERT, FRAG]].map((pair) => {
      const p = gl.createProgram()!;
      pair.forEach((src, i) => {
        const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      return p;
    });
    for (const name of ['ring', 'galaxy', 'sea', 'hall', 'globe', 'tube', 'embers', 'edge'] as ShapeName[]) {
      await rest();
      w.shapes.set(name, w.buffer(makeShape(name, count, window.innerWidth / window.innerHeight)));
    }
    w.seeds = w.buffer(makeSeeds(count));
    w.quad = w.buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    for (let i = 0; wait && i < 60 && !programs.every((p) => gl.getProgramParameter(p, wait.COMPLETION_STATUS_KHR)); i++) await rest();
    for (const p of programs) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`world shader: ${gl.getProgramInfoLog(p)} ${gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
    [w.sky, w.dots] = programs;
    return w;
  }

  private buffer(data: Float32Array): WebGLBuffer {
    const b = this.gl.createBuffer()!;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, b);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
    return b;
  }

  private u(p: WebGLProgram, name: string) {
    const key = (p === this.sky ? 's' : 'd') + name;
    if (!this.at.has(key)) this.at.set(key, this.gl.getUniformLocation(p, name));
    return this.at.get(key)!;
  }

  resize(w: number, h: number, sharp: number) {
    this.aspect = w / h;
    this.half = h / 2;
    this.dpr = sharp;
    this.canvas.width = Math.round(w * sharp);
    this.canvas.height = Math.round(h * sharp);
  }

  /** Fewer lights, when the machine can not keep up. */
  lighten() {
    this.share = Math.max(0.55, this.share * 0.75);
  }

  draw(v: Look) {
    const { gl, aspect } = this;
    const tall = aspect < 1;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    // Which two shapes, and how far between them.
    let from: Stop;
    let to: Stop;
    let mix: number;
    if (v.enter < 1) {
      START.wide[3] = START.tall[3] = 114 / this.half; // the size of the sound circle
      START.wide[1] = START.tall[1] = 1 - window.innerHeight / (2 * this.half); // and its place, above a phone's address bar
      [from, to, mix] = [START, STOPS[0], v.enter];
    } else {
      const i = Math.min(STOPS.length - 2, Math.max(0, Math.floor(v.flow)));
      [from, to, mix] = [STOPS[i], STOPS[i + 1], v.flow - i];
    }

    const at = (q: Stop) => (tall ? q.tall : q.wide);
    const blend = (x: number, y: number, k: number) => x + (y - x) * k;
    const soft = mix * mix * (3 - 2 * mix);
    const tint = [0, 1, 2].map((c) => blend(blend(from.night[c], to.night[c], soft), blend(from.day[c], to.day[c], soft), v.day));
    // A planet rises with its shape and sinks when the shape goes.
    const host = (to.rim?.[0] ?? 0) * soft > (from.rim?.[0] ?? 0) * (1 - soft) ? to : from;
    const up = host.rim ? Math.pow(host === to ? soft : 1 - soft, 2) : 0;
    const [bx, by, bz, size] = at(host);
    const heart = at(from.core ? from : to);
    const glow = blend(from.core ?? 0, to.core ?? 0, soft);

    gl.disable(gl.BLEND);
    gl.useProgram(this.sky);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const a = gl.getAttribLocation(this.sky, 'a_p');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(this.u(this.sky, 'u_day'), v.day);
    gl.uniform1f(this.u(this.sky, 'u_time'), v.time);
    gl.uniform1f(this.u(this.sky, 'u_aspect'), aspect);
    gl.uniform1f(this.u(this.sky, 'u_beat'), v.beat);
    gl.uniform1f(this.u(this.sky, 'u_way'), v.way);
    gl.uniform3fv(this.u(this.sky, 'u_tint'), tint);
    gl.uniform4f(this.u(this.sky, 'u_ball'), bx * aspect, by - (1 - up) * size * 0.25, bz, size * 0.985);
    gl.uniform2f(this.u(this.sky, 'u_rim'), up, host.rim?.[1] ?? 6);
    gl.uniform3f(this.u(this.sky, 'u_core'), heart[0] * aspect, heart[1], glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(a);

    const p = this.dots;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // night: alpha 0, so light adds up; day: petals cover
    gl.useProgram(p);
    const bind = (name: string, buf: WebGLBuffer, size: number) => {
      const loc = gl.getAttribLocation(p, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    bind('a_from', this.shapes.get(from.shape)!, 3);
    bind('a_to', this.shapes.get(to.shape)!, 3);
    bind('a_seed', this.seeds, 4);
    const one = (n: string, x: number) => gl.uniform1f(this.u(p, n), x);
    one('u_mix', mix);
    one('u_time', v.time);
    one('u_aspect', aspect);
    one('u_px', this.dpr * 3.1 * Math.min(1.3, Math.max(0.8, this.half / 430)));
    one('u_beat', v.beat);
    one('u_day', v.day);
    one('u_travel', v.travel);
    one('u_loop', TUNNEL);
    one('u_burst', v.burst);
    gl.uniform4fv(this.u(p, 'u_atA'), tall ? from.tall : from.wide);
    gl.uniform4fv(this.u(p, 'u_atB'), tall ? to.tall : to.wide);
    gl.uniform4fv(this.u(p, 'u_isA'), from.is);
    gl.uniform4fv(this.u(p, 'u_isB'), to.is);
    gl.uniformMatrix3fv(this.u(p, 'u_turnA'), false, spin(from.turn(v.time)));
    gl.uniformMatrix3fv(this.u(p, 'u_turnB'), false, spin(to.turn(v.time)));
    // On a phone the words stand right on the lights, most of all by day.
    const calm = tall ? 0.82 - 0.27 * v.day : 1 - 0.2 * v.day;
    gl.uniform2f(this.u(p, 'u_lookA'), from.look[0] * calm, from.look[1]);
    gl.uniform2f(this.u(p, 'u_lookB'), to.look[0] * calm, to.look[1]);
    gl.uniform3fv(this.u(p, 'u_ptr'), v.ptr);
    for (let i = 0; i < 3; i++) {
      const k = i === 0 ? 0.55 : 0.15; // the colour of the place leads
      gl.uniform3fv(this.u(p, `u_c${i}`), [0, 1, 2].map((c) => {
        const own = NIGHT[i][c] + (DAY[i][c] - NIGHT[i][c]) * v.day;
        return own + (tint[c] - own) * k;
      }));
    }
    gl.drawArrays(gl.POINTS, 0, Math.round(this.count * this.share * (1 - 0.42 * v.day)));
  }
}
