// The sky, then the swarm. Both are cheap on purpose: a few waves of light for the
// sky, and one small dot for each light.

export const SKY_VERT = `
attribute vec2 a_p;
varying vec2 v;
void main(){ v = a_p*.5+.5; gl_Position = vec4(a_p,0.,1.); }`;

export const SKY_FRAG = `
precision highp float;
varying vec2 v;
uniform float u_day, u_time, u_aspect, u_beat, u_way;
uniform vec3 u_tint;
uniform vec4 u_ball;  // a planet: its middle and its size
uniform vec2 u_rim;   // how much of it shows, and how wide its air glows
uniform vec3 u_core;  // the heart of the galaxy: place and strength
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p = vec2((v.x-.5)*u_aspect, v.y-.5);
  float n = sin(p.x*2.1+u_time*.05+sin(p.y*2.7-u_time*.04)*1.3)*sin(p.y*2.4+u_time*.03+sin(p.x*1.7)*1.1);
  n = n*.5+.5;
  // the light of this chapter: top right and bottom left, as soft clouds
  float a = exp(-3.2*length((p-vec2(.38*u_aspect,.34))*vec2(.9,1.25)));
  float b = exp(-3.6*length((p-vec2(-.42*u_aspect,-.42))*vec2(.9,1.2)));
  float cloud = (a+b*.7)*(.55+.75*n);
  vec3 night = mix(vec3(.016,.013,.045), vec3(.034,.030,.105), smoothstep(0.,1.,v.y));
  night += u_tint*cloud*(.30+.14*u_beat);
  float core = length((p*2.-u_core.xy)*vec2(1.,1.35));
  night += u_core.z*(mix(u_tint,vec3(1.,.86,.95),.35)*exp(-core*3.4)*.34+vec3(.5,.36,.95)*exp(-core*1.5)*.13)*(1.+.5*u_beat);
  // day: a low sun that crosses the sky on your way down the page
  vec2 sun = vec2(mix(.36,-.36,u_way)*u_aspect, .18+.16*sin(u_way*3.1416));
  float d = length(p-sun);
  vec3 day = mix(vec3(.988,.905,.815), vec3(.975,.935,.945), smoothstep(.0,1.,v.y));
  day = mix(day, vec3(1.,.985,.93), .9*exp(-d*d*16.));
  day = mix(day, vec3(1.,.80,.60), .34*exp(-d*2.1));
  day = mix(day, mix(u_tint,vec3(1.,.93,.88),.55), .34*clamp(cloud,0.,1.));
  // the planet, from the same eye as the lights: the nearest that this line of sight
  // comes to it decides between its dark body, the edge, and the air above it
  vec3 dir = normalize(vec3(p*2.,-3.));
  vec3 oc = vec3(0.,0.,3.)-u_ball.xyz;
  float b2 = dot(oc,dir);
  float h = sqrt(max(dot(oc,oc)-b2*b2,0.))-u_ball.w;
  float body = smoothstep(.006,-.006,h)*u_rim.x;
  float lean = .55+.45*dot(normalize(p*2.-u_ball.xy/(3.-u_ball.z)*3.+1e-4), vec2(.5,.866));
  float air = h > 0. ? exp(-h*u_rim.y) : exp(h*u_rim.y*1.1);
  night = mix(night, night*.35+vec3(.006,.008,.022), body);
  night += u_rim.x*lean*(mix(u_tint,vec3(.75,.85,1.),.3)*air*.62+vec3(1.,.95,.95)*exp(-abs(h)*u_rim.y*7.)*.55);
  day = mix(day, mix(vec3(1.,.965,.93),u_tint,.08), body*.6);
  day = mix(day, vec3(1.,.99,.95), u_rim.x*lean*clamp(air*.55+exp(-abs(h)*u_rim.y*6.)*.5,0.,1.));
  vec3 c = mix(night, day, u_day);
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy)-.5)/255., 1.);
}`;

export const VERT = `
precision highp float;
attribute vec3 a_from, a_to;
attribute vec4 a_seed;
uniform float u_mix, u_time, u_aspect, u_px, u_beat, u_travel, u_loop, u_burst;
uniform mediump float u_day; // the same precision as in FRAG, or the two do not link
uniform vec4 u_atA, u_atB;   // x (parts of the half width), y, z, size
uniform vec4 u_isA, u_isB;   // sea, corridor, rising, ball
uniform mat3 u_turnA, u_turnB;
uniform vec2 u_lookA, u_lookB; // strength of the light, size of a dot
uniform vec3 u_ptr;
uniform vec3 u_c0, u_c1, u_c2;
varying vec4 v_c;
varying vec2 v_spin;

vec3 stand(vec3 p, vec4 at, mat3 turn, vec4 is, out float lit){
  lit = 1.;
  p.y += is.x*step(p.y,0.)*(.085*sin(p.x*1.7+u_time*.8)+.07*sin(p.z*1.5-u_time*.65)+.035*sin(p.x*3.3-p.z*2.1+u_time*1.1));
  float z = mod(p.z+u_travel, u_loop);
  lit *= mix(1., smoothstep(0.,.45,z/u_loop), is.y);
  p.z = mix(p.z, z+2.9-u_loop, is.y);
  p.y += is.z*(mod(p.y+1.7+u_time*(.05+.09*a_seed.x),3.4)-1.7-p.y);
  p.x += is.z*.09*sin(u_time*.5+a_seed.z*40.);
  vec3 q = turn*p;
  vec3 w = q*at.w + vec3(at.x*u_aspect, at.y, at.z);
  lit *= mix(1., smoothstep(-.12,.5,dot(q, normalize(vec3(0.,0.,3.)-w))), is.w);
  return w;
}

void main(){
  float m = clamp(u_mix*1.6-a_seed.x*.6, 0., 1.);
  m = m*m*(3.-2.*m);
  float la, lb;
  vec3 p = mix(stand(a_from,u_atA,u_turnA,u_isA,la), stand(a_to,u_atB,u_turnB,u_isB,lb), m);
  float lit = mix(la,lb,m);
  vec2 look = mix(u_lookA,u_lookB,m);
  float fly = 4.*m*(1.-m);
  float w = a_seed.w*6.2832;
  // on the way each light takes its own curve
  p += fly*.42*vec3(cos(w+m*3.), sin(w*1.7+m*3.), sin(w*2.3))*(.3+a_seed.z);
  p += u_burst*vec3(cos(w),sin(w),a_seed.z*2.)*(.2+a_seed.x);
  p += .012*vec3(sin(u_time*.7+w),cos(u_time*.6+w*2.),0.);
  float depth = 3.-p.z;
  float k = 3./max(depth,.08);
  vec2 s = p.xy*k;
  vec2 d = s-u_ptr.xy;
  s += normalize(d+1e-4)*u_ptr.z*.13*exp(-dot(d,d)*11.);
  gl_Position = vec4(s.x/u_aspect, s.y, 0., 1.);
  if (depth < .16) gl_Position = vec4(3.,3.,0.,1.);
  float big = step(1.5,a_seed.y);
  float size = mix(mix(.5,.95,u_day)+1.9*pow(min(a_seed.y,1.),7.), 3.2, big);
  float twinkle = .72+.28*sin(u_time*(1.+a_seed.x*2.2)+w*3.);
  float px = u_px*look.y*size*min(k,5.)*(1.+u_beat*.55)*mix(1.,1.8,u_day);
  gl_PointSize = clamp(px, 1.3, 46.);
  float far = smoothstep(12.5,3.4,depth);
  // a dot can not get smaller than a pixel, so it gets weaker
  float weak = min(1., px/1.3);
  float a = lit*look.x*far*weak*mix(twinkle,1.,u_day)*(1.+u_beat*.5)*smoothstep(.16,.7,depth);
  vec3 c = mix(u_c0, mix(u_c1,u_c2,smoothstep(.5,1.,a_seed.z)), smoothstep(.15,.6,a_seed.z));
  c = mix(c, mix(vec3(1.), c*.8, u_day), big*.65);
  v_c = vec4(c, min(a,1.3));
  float spin = w+u_time*(.2+a_seed.x*.5);
  v_spin = vec2(cos(spin), sin(spin));
}`;

export const FRAG = `
precision mediump float;
uniform mediump float u_day;
varying vec4 v_c;
varying vec2 v_spin;
void main(){
  vec2 q = gl_PointCoord*2.-1.;
  float r = dot(q,q);
  float star = max(0.,1.-r); star = star*star*.8 + pow(star,9.);
  // by day the lights are petals
  vec2 e = vec2(q.x*v_spin.x+q.y*v_spin.y, (q.y*v_spin.x-q.x*v_spin.y)*1.75+q.x*.0);
  e.y += e.x*e.x*.5-.2;
  float petal = smoothstep(1.,.72,length(e));
  float a = mix(star, petal*.82, u_day)*min(v_c.a,1.);
  vec3 c = v_c.rgb*mix(1., .94+.2*e.y, u_day)*max(1.,v_c.a);
  gl_FragColor = vec4(c*a, a*u_day);
}`;
