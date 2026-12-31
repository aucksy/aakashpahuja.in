// The signature liquid-glass ripple — a GLSL fragment shader (§16.1, §20).
// DOM filters can't do same-colour optical refraction; this must be a shader.
//
// Ported verbatim from the canonical `mountRipple` prototype in the Experience
// Blueprint. Only the vertex stage was adapted for a three.js fullscreen quad:
// three injects `position`/`uv` attributes, so we output clip-space directly and
// flip V to put (0,0) at the top-left — matching the pointer + object space and
// the CanvasTexture (which we upload with flipY=false).
//
// What the fragment does, in order:
//   1. slope()   — gradient of the decaying sine-ring height sources (the wipe
//                  waves) + a faint idle breathing ripple.
//   2. clarity() — condensation mask: cleared under the cursor / recent wipes /
//                  the global `u_clear` pulse, re-frosting over time.
//   3. refraction — displace scene UVs by the height gradient (same-colour, no
//                   tint — expensive optical glass, not water).
//   4. blur       — 5×5 box blur that tightens where the glass is clear.
//   5. chromatic aberration, frost mix, specular glint, vignette.

export const MAX = 12; // max simultaneous ripple sources (ring buffer)

export const vertexShader = /* glsl */ `
  varying vec2 v_uv;
  void main() {
    v_uv = vec2(uv.x, 1.0 - uv.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const fragmentShader = /* glsl */ `
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform sampler2D u_trail; // wipe-trail clarity accumulation (alpha channel)
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_ptr;
  uniform float u_ptrOn;
  uniform float u_clear;
  uniform vec3 u_frost;
  uniform vec2 u_orig[${MAX}];
  uniform float u_age[${MAX}];
  uniform float u_amp[${MAX}];
  uniform float u_fade; // 1 = opaque glass overlay · 0 = dissolved into the 3D city
  uniform float u_rest; // scene-through at rest — theme-tuned (dark hides more)

  // Slope of the ripple height field at q. Solved exactly in ONE pass over the
  // sources; it used to be measured by evaluating the whole field four times.
  vec2 slope(vec2 q) {
    vec2 g = vec2(0.0);
    for (int i = 0; i < ${MAX}; i++) {
      if (u_age[i] >= 0.0) {
        vec2 v = q - u_orig[i];
        float d = max(length(v), 1e-4);
        float t = u_age[i];
        float x = d - t * 0.30;
        float e = exp(-t * 1.4 - x * x / 0.0144) * u_amp[i];
        g += (v / d) * e * (38.0 * cos(x * 38.0) - sin(x * 38.0) * x / 0.0072);
      }
    }
    float ax = q.x * 10.0 + u_time * 0.5;
    float ay = q.y * 8.0 - u_time * 0.45;
    g += 0.011 * vec2(10.0 * cos(ax) * sin(ay), 8.0 * sin(ax) * cos(ay));
    return g * 0.72;
  }

  // The scene texture is uploaded as plain bytes and decoded here. Asking the
  // GPU for an sRGB texture instead pushes every canvas upload through a slow
  // CPU copy (measured 18.6 ms vs 2.9 ms per frame on an AMD Vega 8).
  vec3 toLinear(vec3 c) {
    return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045))));
  }

  float clarity(vec2 q) {
    // Persistent wipe trail: painted at the pointer on the CPU, re-frosting
    // exponentially — this is what makes a swipe leave a long clear path.
    float c = texture2D(u_trail, q).a;
    for (int i = 0; i < ${MAX}; i++) {
      if (u_age[i] >= 0.0) {
        float t = u_age[i];
        float d = distance(q, u_orig[i]);
        c = max(c, exp(-t * 1.1) * smoothstep(0.16, 0.0, d));
      }
    }
    float dP = distance(q, u_ptr);
    c = max(c, u_ptrOn * smoothstep(0.17, 0.0, dP));
    c = max(c, u_clear);
    return clamp(c, 0.0, 1.0);
  }

  void main() {
    vec2 uv = v_uv;
    uv.x += 0.0035 * sin(v_uv.y * 8.0 + u_time * 0.5);
    uv.y += 0.0035 * cos(v_uv.x * 7.0 + u_time * 0.4);
    vec2 e = vec2(1.5 / u_res.x, 1.5 / u_res.y);
    vec2 grad = slope(v_uv) * 2.0 * e;
    float cl = clarity(v_uv);
    vec2 suv = uv - grad * (0.35 + cl * 0.5);
    float blur = mix(3.0, 0.28, cl) / u_res.y;
    vec3 col = vec3(0.0);
    float w = 0.0;
    for (int j = -2; j <= 2; j++) {
      for (int k = -2; k <= 2; k++) {
        vec2 o = vec2(float(j), float(k)) * blur;
        col += texture2D(u_tex, suv + o).rgb;
        w += 1.0;
      }
    }
    col /= w;
    vec3 c2 = col;
    c2.r = texture2D(u_tex, suv + grad * 0.012).r;
    c2.b = texture2D(u_tex, suv - grad * 0.012).b;
    col = toLinear(mix(col, c2, 0.5));
    // Frost opacity: heavily frosted at rest — the world is HIDDEN except where
    // the cursor/finger wipes (~90% clear trail), then it re-frosts. u_rest is
    // theme-tuned: dark frost is dark, so it needs a lower floor than light's
    // milky white to conceal equally well.
    col = mix(u_frost, col, mix(u_rest, 0.92, cl));
    float spec = pow(clamp(length(grad) * 8.0, 0.0, 1.0), 1.5);
    col += spec * 0.10 * cl;
    float vig = smoothstep(1.15, 0.25, distance(v_uv, vec2(0.5)));
    col *= mix(0.82, 1.05, vig);
    gl_FragColor = vec4(col, u_fade);
    // No-op inside the post chain; encodes when drawing straight to the screen,
    // so the glass keeps the same brightness with and without post.
    #include <colorspace_fragment>
  }
`;
