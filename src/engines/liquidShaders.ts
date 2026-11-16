/**
 * The Liquid_Renderer's shaders (70.1, 70.4): `HEAD`, `BLOOD_FS` and `WAX_FS` of `liquid.js`
 * (lines 132 to 293), copied as they are. The Prototype kept them to what SkSL also accepts
 * (constant loop bounds, no textures, derivatives, `continue` or `break`), and each ends in
 * `vec4 liquid(vec2 p)` with `p` in layout pt, y down, and a premultiplied result.
 *
 * The web wrapper of `liquid.js` is replaced by the Skia RuntimeEffect wrapper the Prototype names:
 * `half4 main(vec2 xy){return liquid(xy/uScale);}`. Skia hands `main` the point in the canvas's own
 * units, so `uScale` is the canvas's units per layout pt.
 *
 * Shader source strings are the one place colour literals may live (steering 1, rule 2).
 */

const HEAD = `
uniform vec2 uRes;      // size of the picture in layout px
uniform float uScale;   // device px per layout px
uniform float uTime;
float sdRoundBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
// a rod from the origin straight down to (0,h), radius r1 at the top and r2 at the bottom
float sdTaper(vec2 p, float r1, float r2, float h){
  p.x = abs(p.x); float b = clamp((r1 - r2) / h, -.98, .98); float a = sqrt(1. - b * b); float k = dot(p, vec2(-b, a));
  if (k < 0.) return length(p) - r1;
  if (k > a * h) return length(p - vec2(0., h)) - r2;
  return dot(p, vec2(a, b)) - r1;
}`;

// Blood: the body (a button face, or the column in a tube) and every run from it are one distance field joined
// with a smooth minimum, so the surface is continuous from face to bead. Lit as a rounded, wet surface.
const BLOOD_FS =
  HEAD +
  `
uniform vec4 uBody;     // x, y, w, h
uniform float uRad;     // corner radius of the body
uniform float uBevel;   // how far in from an edge the surface is still curving
uniform vec3 uTop;      // colour at the top of the body
uniform vec3 uBot;      // colour at the bottom of the body
uniform float uFlow;    // 1 = the body streams (a tube), 0 = it is still (a button)
uniform float uShadow;  // 1 = the body casts a soft shadow under itself
uniform vec4 uD[6];     // run: x, length, radius at the edge, radius of the thread
uniform float uDb[6];   // run: radius of the bead (0 = no run)
uniform vec3 uP[6];     // free drop: x, y, radius (0 = none)
float body(vec2 p){ return sdRoundBox(p - (uBody.xy + uBody.zw * .5), uBody.zw * .5, uRad); }
float runs(vec2 p){
  float y0 = uBody.y + uBody.w - 1.2; float d = 1e4;
  for (int i = 0; i < 6; i++) {
    if (uDb[i] > 0.) { vec2 q = p - vec2(uD[i].x, y0); float len = max(uD[i].y, .01);
      float sr = uD[i].z * 5.5;                                                    // a wide, shallow sag of the edge itself
      float sag = max(length(q - vec2(0., uD[i].z * .6 - sr)) - sr, -2. - q.y);
      float run = smin(sdTaper(q, uD[i].z, uD[i].w, len), length((q - vec2(0., len)) * vec2(1., .86)) - uDb[i], 1.3);
      d = min(d, smin(sag, run, 2.2)); }
  }
  return d;
}
float drops(vec2 p){
  float d = 1e4;
  for (int i = 0; i < 6; i++) { if (uP[i].z > 0.) { vec2 q = p - uP[i].xy; q.y *= .84; d = min(d, length(q) - uP[i].z); } }
  return d;
}
float map(vec2 p){ return min(smin(body(p), runs(p), 3.4), drops(p)); }
vec4 liquid(vec2 p){
  float d = map(p);
  float shade = uShadow * smoothstep(10., 0., body(p - vec2(0., 4.))) * .5;
  if (d > 1.) return vec4(0., 0., 0., shade);
  float e = .6;
  vec2 g = vec2(map(p + vec2(e, 0.)) - map(p - vec2(e, 0.)), map(p + vec2(0., e)) - map(p - vec2(0., e))) / (2. * e);
  float t = clamp(-d / uBevel, 0., 1.); float hh = sqrt(max(1. - (1. - t) * (1. - t), 0.));
  vec3 n = normalize(vec3(g * (1. - t) / max(hh, .14), 1.));
  vec3 L = normalize(vec3(-.45, -.7, .55)); vec3 H = normalize(L + vec3(0., 0., 1.));
  float diff = max(dot(n, L), 0.); float spec = pow(max(dot(n, H), 0.), 70.);
  float below = smoothstep(uBody.y + uBody.w - 3., uBody.y + uBody.w + 2., p.y);
  vec3 face = mix(uTop, uBot, clamp((p.y - uBody.y) / uBody.w, 0., 1.));
  face *= 1. + uFlow * .15 * (sin((p.x - uTime * 26.) * .22 + sin(p.y * .9 + uTime) * 1.6) * .5 + sin((p.x - uTime * 41.) * .09) * .5);
  vec3 col = mix(face, mix(uBot * 2.1, uBot * .85, t), below);      // a run is brighter where it is thin
  col *= .58 + .62 * diff;
  col += spec * vec3(1., .86, .8) * (.7 + .3 * below);
  col += pow(1. - n.z, 2.) * vec3(.55, .08, .05) * .5;
  float a = smoothstep(.7, -.7, d);
  return vec4(col * a, a + shade * (1. - a));
}`;

// Wax: the whole candle is one surface. It is a cylinder seen from a little above, so its top is an ellipse: the far
// half is the uneven wall of the rim, the near half the edge the wax runs over. Runs start anywhere round it; the
// ones at the sides show in profile. What reaches the bottom gathers in lumps. One height field carries the round of
// the column, the runs and the lumps, and the light comes from that. The wick is drawn here too, standing in the pool.
const WAX_FS =
  HEAD +
  `
uniform vec4 uBody;     // the wax: x, y, w, h
uniform float uFlick;   // the flame's brightness, about 1
uniform float uPool;    // how far the puddle at the foot has spread
uniform vec4 uR[8];     // run: x, length, radius of the thread, radius of the bead
uniform vec3 uRs[8];    // run: heat (1 molten, 0 set), presence (0 = none), width as seen (1 facing us, less round the side)
uniform float uF[8];    // the lumps of wax that have gathered round the foot: radius of each (0 = none)
const float RY = 5.2;   // the top is a circle seen from a little above: this is half its height on screen

float sdEll(vec2 p, vec2 r){ float k0 = length(p / r); if (k0 < .001) return -min(r.x, r.y); return k0 * (k0 - 1.) / length(p / (r * r)); }
// the wall of wax round the back of the pool has burned down unevenly
float wallH(float x){ return 1.3 + sin(x * .33 + 1.7) + .6 * sin(x * .9 + .4); }
// the candle: a column, closed at the top by the far half of its rim
float bodyD(vec2 p){
  float hw = uBody.z * .5; vec2 c = vec2(uBody.x + hw, uBody.y + RY);
  float column = max(abs(p.x - c.x) - hw, max(c.y - 1. - p.y, p.y - (uBody.y + uBody.w)));
  return min(column, sdEll(p - c, vec2(hw, RY + wallH(p.x))));
}
// every run of wax: x = distance to the nearest, y = that run's heat
vec2 runsD(vec2 p){
  float hw = uBody.z * .5; float cx = uBody.x + hw; float yc = uBody.y + RY;
  vec2 best = vec2(1e4, 0.);
  for (int i = 0; i < 8; i++) {
    float s = uRs[i].y;
    if (s > 0.) {
      float u = clamp((uR[i].x - cx) / hw, -1., 1.);
      float r = uR[i].z * s; float len = max(uR[i].y, .01); float wf = uRs[i].z;
      vec2 q = p - vec2(uR[i].x, yc + RY * sqrt(1. - u * u) - .8);          // it goes over the near edge of the rim, wherever round the candle that is
      float ph = uR[i].x * 1.7;
      q.x += sin(q.y * .09 + ph) * 1.2 * smoothstep(0., 16., q.y);          // it wanders a little on its way down
      q.x /= wf;                                                             // a run round the side is seen narrower
      float di = sdTaper(q, r * 1.5 + .9, r, len);
      di = smin(di, length(q - vec2(0., len * .42)) - r * 1.3, 1.6);         // wax gathers part-way down
      di = smin(di, length((q - vec2(0., len)) * vec2(1., .8)) - uR[i].w * s, 1.2);   // and in a bead at the tip
      di = (di - .35 * sin(q.y * .21 + ph * 1.3)) * wf;                      // and is not the same width all the way
      if (di < best.x) best = vec2(di, uRs[i].x);
    }
  }
  return best;
}
// what has run all the way down: lumps crowded round the foot, standing in a shallow puddle
float footD(vec2 p){
  float hw = uBody.z * .5; float bottom = uBody.y + uBody.w;
  vec2 pr = vec2(hw + 5. + uPool, 3.6);
  float d = sdEll(p - vec2(uBody.x + hw, bottom - .5), pr);
  for (int i = 0; i < 8; i++) {
    float r = uF[i];
    if (r > 0.) { float fx = uBody.x - 5. + (uBody.z + 10.) * (float(i) + .5) / 8.; d = smin(d, length((p - vec2(fx, bottom - r * .8)) * vec2(.8, 1.)) - r, 1.9); }
  }
  return d;
}
float wickD(vec2 p){
  vec2 a = vec2(uBody.x + uBody.z * .5, uBody.y + RY + 1.5); vec2 pa = p - a; vec2 ba = vec2(1.4, -13.);
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - .95;
}
float mapW(vec2 p){ return max(smin(smin(bodyD(p), runsD(p).x, 2.4), footD(p), 3.), p.y - (uBody.y + uBody.w + .8)); }
// how far each point of the wax stands toward the eye: the round of the column, the runs on it, the lumps at its foot
float height(vec2 p){
  float hw = uBody.z * .5; float x = (p.x - (uBody.x + hw)) / hw; float round = sqrt(max(1. - x * x, 0.)); float inside = step(bodyD(p), 0.);
  float hc = round * hw * .9 * inside;
  float tr = clamp(-runsD(p).x / 2.6, 0., 1.);
  float hr = 3.6 * sqrt(max(1. - (1. - tr) * (1. - tr), 0.));
  float tf = clamp(-footD(p) / 3.2, 0., 1.);
  float hf = 4.4 * sqrt(max(1. - (1. - tf) * (1. - tf), 0.));
  float ly = (p.y - (uBody.y + RY + RY * round + 1.4)) / 1.6;
  return hc + hr + hf + 1.4 * exp(-ly * ly) * inside;                                 // and the lip under the near edge of the rim
}
vec4 liquid(vec2 p){
  float dw = mapW(p); float dk = wickD(p);
  if (min(dw, dk) > 1.) return vec4(0.);
  float hw = uBody.z * .5; float cx = uBody.x + hw; float yc = uBody.y + RY;
  float e = 1.1;
  vec3 n = normalize(vec3(height(p - vec2(e, 0.)) - height(p + vec2(e, 0.)), height(p - vec2(0., e)) - height(p + vec2(0., e)), 2. * e));
  vec2 run = runsD(p); float heat = run.y; float inRun = smoothstep(.4, -.6, run.x);
  float x = clamp((p.x - cx) / hw, -1., 1.); float round = sqrt(1. - x * x);
  vec3 L = normalize(vec3(-.14, -.4, .9)); vec3 H = normalize(L + vec3(0., 0., 1.));
  float wrap = clamp((dot(n, L) + .4) / 1.4, 0., 1.); float nh = max(dot(n, H), 0.);
  float fy = clamp((p.y - uBody.y) / uBody.w, 0., 1.);
  float inFoot = smoothstep(.5, -3., footD(p));
  float facing = max(round, max(.8 * inRun, .75 * inFoot));               // a run in profile at the side, and the wax round the foot, still catch the light
  vec3 col = vec3(1., .95, .83) * (.26 + .84 * wrap);
  col *= mix(.56, 1., pow(facing, .7));                                   // both sides fall away into shadow: it is a cylinder
  col *= mix(1., .7, smoothstep(.08, 1., fy));                            // and it dims away from the flame
  col += vec3(1., .6, .2) * exp(-fy * 3.6) * (.34 + .46 * facing) * uFlick;  // the flame showing through the wax near the top
  col = mix(col, col * vec3(1.06, .97, .84) + vec3(.05, .02, 0.), heat * inRun);   // molten wax is warmer and clearer
  col *= 1. - smoothstep(3., 0., runsD(p - vec2(1.5, 1.2)).x) * (1. - inRun) * .17;   // each run throws a small shadow on the candle
  col += pow(nh, 18.) * .1 + pow(nh, 70.) * .6 * heat * inRun;
  // the top, seen from a little above: the rim, the lit wall at the back, and the pool of clear wax the wick stands in
  vec2 tq = p - vec2(cx, yc);
  float eo = length(tq / vec2(hw, tq.y < 0. ? RY + wallH(p.x) : RY));                 // 1 on the rim
  float ei = length((tq - vec2(0., .5)) / vec2(hw - 3.4, RY - 1.9));                  // 1 at the edge of the pool
  vec3 pool = mix(vec3(1., .98, .84), vec3(1., .76, .36), smoothstep(.1, 1., ei)) * (.92 + .1 * uFlick);
  pool *= 1. - .45 * smoothstep(2.6, .6, length(tq - vec2(0., 1.2)));                 // the dark where the wick goes in
  vec3 face = mix(vec3(1., .96, .82), vec3(1., .86, .54), step(tq.y, 0.)) * (.92 + .1 * uFlick);
  face = mix(face, pool, smoothstep(1., .86, ei));
  face *= 1. - .3 * smoothstep(.8, 1., ei) * smoothstep(1.3, 1., ei) * step(0., tq.y);   // the near lip shades the edge of the pool
  col = mix(col, face, smoothstep(1.03, .95, eo) * (1. - inRun));
  // the wick: charred, with an ember where it meets the flame
  vec3 wick = mix(vec3(.07, .05, .04), vec3(1., .5, .12), smoothstep(yc - 6., yc - 11.5, p.y) * .85);
  float aw = smoothstep(.7, -.7, dw); float ak = smoothstep(.6, -.6, dk);
  return vec4(col * aw * (1. - ak) + wick * ak, aw + ak * (1. - aw));
}`;

/** The Skia RuntimeEffect wrapper of `liquid.js` line 9 (70.1). */
const SKIA_MAIN = `
half4 main(vec2 xy){return liquid(xy/uScale);}`;

export type LiquidShaderName = 'blood' | 'wax';

/** The SkSL source of each shader: the Prototype's fragment shader and the Skia wrapper. */
export const LIQUID_SKSL: Readonly<Record<LiquidShaderName, string>> = {
  blood: BLOOD_FS + SKIA_MAIN,
  wax: WAX_FS + SKIA_MAIN,
};

/** `rgb()` of `liquid.js`: `#rrggbb` to three channels in 0 to 1. */
function rgb(hex: string): readonly [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];
}

/**
 * The colours `liquid.js` hands the blood shader (70.2): the face of a blood button
 * (`#9a2419` to `#59110c`) and the column in a bar or groove (`#d8382b` to `#4a0605`).
 */
export const BLOOD_COLOURS = {
  button: { top: rgb('#9a2419'), bot: rgb('#59110c') },
  bar: { top: rgb('#d8382b'), bot: rgb('#4a0605') },
} as const;
