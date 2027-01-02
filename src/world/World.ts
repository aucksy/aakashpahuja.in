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
  turn: (t: number) => V3;
}

const GALAXY: Stop = { shape: 'galaxy', wide: [0.36, 0.08, 0, 1.7], tall: [0.05, 0.1, 0, 1.15], is: [0, 0, 0, 0], look: [0.8, 1], turn: (t) => [1.02, t * 0.07, -0.34] };
const BALL: V4 = [0, 0, 0, 1];
const WAY: V4 = [0, 1, 0, 0];

/** One for each place on the page, in order (see `places` in WorldBackdrop). */
export const STOPS: Stop[] = [
  GALAXY,
  { shape: 'sea', wide: [0, -0.16, 0, 1], tall: [0, -0.22, 0, 1], is: [1, 0, 0, 0], look: [0.85, 0.95], turn: () => [0, 0, 0] },
  { shape: 'hall', wide: [0, 0, 0, 1], tall: [0, 0, 0, 0.8], is: WAY, look: [1, 1], turn: (t) => [0, 0, t * 0.03] },
  { shape: 'globe', wide: [0.58, -0.04, -0.2, 1.02], tall: [0.4, 0.3, -0.2, 0.62], is: BALL, look: [0.75, 0.8], turn: (t) => [0.34, t * 0.09 + 2.9, 0.1] },
  { shape: 'tube', wide: [0, 0, 0, 1], tall: [0, 0, 0, 0.72], is: WAY, look: [1, 1.1], turn: (t) => [0, 0, t * 0.05] },
  { shape: 'embers', wide: [0, 0, 0, 1], tall: [0, 0, 0, 1], is: [0, 0, 1, 0], look: [0.8, 1.15], turn: () => [0, 0, 0] },
  { shape: 'globe', wide: [0, -5.45, -3, 4.7], tall: [0, -5.5, -3, 4.7], is: BALL, look: [1, 1.5], turn: (t) => [1.05, t * 0.03 + 2.4, 0] },
];

const START: Stop = { shape: 'ring', wide: [0, 0, 0, 0.25], tall: [0, 0, 0, 0.25], is: [0, 0, 0, 0], look: [1, 0.9], turn: (t) => [0, 0, t * 0.5] };

const NIGHT: V3[] = [[0.36, 0.9, 0.88], [0.55, 0.48, 0.97], [1, 0.42, 0.7]];
const DAY: V3[] = [[0.87, 0.38, 0.4], [0.93, 0.6, 0.27], [0.2, 0.52, 0.58]];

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
  tint: V3;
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
    for (const name of ['ring', 'galaxy', 'sea', 'hall', 'globe', 'tube', 'embers'] as ShapeName[]) {
      await rest();
      w.shapes.set(name, w.buffer(makeShape(name, count)));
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
    this.share = Math.max(0.45, this.share * 0.72);
  }

  draw(v: Look) {
    const { gl, aspect } = this;
    const tall = aspect < 1;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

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
    gl.uniform3fv(this.u(this.sky, 'u_tint'), v.tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(a);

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
    gl.uniform2fv(this.u(p, 'u_lookA'), from.look);
    gl.uniform2fv(this.u(p, 'u_lookB'), to.look);
    gl.uniform3fv(this.u(p, 'u_ptr'), v.ptr);
    for (let i = 0; i < 3; i++) {
      const k = i === 0 ? 0.55 : 0.15; // the chapter's own colour leads
      gl.uniform3fv(this.u(p, `u_c${i}`), [0, 1, 2].map((c) => {
        const own = NIGHT[i][c] + (DAY[i][c] - NIGHT[i][c]) * v.day;
        return own + (v.tint[c] - own) * k;
      }));
    }
    gl.drawArrays(gl.POINTS, 0, Math.round(this.count * this.share));
  }
}
