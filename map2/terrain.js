// The terrain layer AND the vintage film grade: one draw call, one full-screen
// triangle, no post-processing passes.
//
// The old engine spent a 2D canvas redraw per camera commit (293 drawImage
// calls) and then rode a CSS transform between commits, which is why the map
// smeared mid-flight (edge energy 14.8 settled -> 5.5 moving). Here the
// projection is per-pixel in the fragment shader, so every frame is exact at
// its own zoom and there is nothing to stretch.
//
// The film look was 11 stacked full-screen layers, two of them backdrop-filter
// (a read-back of the whole composited page, every frame). Measured cost: about
// half a GPU core whenever ANYTHING on the page animated. Here the same chain
// is arithmetic on a value already in a register -- same recipe, same constants,
// zero extra layers and zero extra draw calls.
import { program, FULLSCREEN_VS, loadTexture } from "./gl.js";
import { SPAN } from "./project.js";

const FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 frag;

uniform vec2  uRes;
uniform float uLon;
uniform float uY;          // camera centre, mercator y (radians)
uniform float uZoom;
uniform sampler2D uWorld;   // satellite relief
uniform sampler2D uIllus;   // the baked illustrated atlas (land tints, alpha = land)
uniform sampler2D uTile;
uniform vec4  uTileBounds; // lon0, lon1, lat0, lat1
uniform float uHasTile;
uniform float uTileMix;
uniform float uIllus_;     // painted sea instead of relief, 0..1
uniform float uTint;       // country fill-opacity, the site's 0.30 -> 0.78 ramp

// --- film: each sub-effect has its own scalar so it can be switched on one at
// --- a time and measured, which is what phase 5 asks for.
uniform float uGrade;      // sepia / saturate / contrast / brightness
uniform float uTone;       // multiply deep teal        (CSS .vf-tone,  0.28)
uniform float uHaze;       // colour-dodge warm pools   (CSS .vf-haze,  1.0)
uniform float uHalo;       // screen warm highlights    (CSS .vf-halo,  0.46)
uniform float uVignette;   // edge + corner falloff     (CSS --vf-vignette, 0.2)
uniform float uScan;       // curved scanlines          (CSS --vf-scan, 0.1)
uniform float uGrain;      // grain + phosphor noise    (CSS --vf-grain, 0.14)
uniform float uSeed;       // frozen while parked, so a still map is a still image

const float PI = 3.141592653589793;
const float SPAN = ${SPAN.toFixed(4)};

float yToLat(float y) { return degrees(2.0 * atan(exp(y)) - PI * 0.5); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 sepia(vec3 c, float a) {
  vec3 s = vec3(
    dot(c, vec3(0.393, 0.769, 0.189)),
    dot(c, vec3(0.349, 0.686, 0.168)),
    dot(c, vec3(0.272, 0.534, 0.131)));
  return mix(c, s, a);
}
vec3 dodge(vec3 base, vec3 top) { return min(base / max(1.0 - top, 1e-3), vec3(1.0)); }
vec3 screenB(vec3 base, vec3 top) { return base + top - base * top; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  float radPerPx = (SPAN / uZoom) / uRes.x;
  vec2 fromCentre = (vUV * uRes) - uRes * 0.5;    // +y is UP (clip space)
  float lon = uLon + degrees(fromCentre.x * radPerPx);
  float merY = uY + fromCentre.y * radPerPx;      // +y up in mercator too
  float lat = yToLat(merY);
  lon = mod(lon + 180.0, 360.0) - 180.0;

  vec3 col;
  if (lat > 84.5 || lat < -84.5) {
    col = vec3(0.047, 0.043, 0.035);
  } else {
    vec2 worldUV = vec2((lon + 180.0) / 360.0, (90.0 - lat) / 180.0);
    col = texture(uWorld, worldUV).rgb;
    vec3 blurred = textureLod(uWorld, worldUV, 5.0).rgb;

    // --- the illustrated atlas. This IS the Gezeceyik map: a painted sea with
    // flat country tints over it at the site's own fill-opacity (0.30 at world
    // scale, ramping to 0.78 as the camera comes in). The old engine rebuilt
    // those 241 fills from topojson through d3-geo on every camera commit; it
    // is a picture that never changes, so here it is one texture fetch. The sea
    // gradient and its three pools stay in screen space, as the CSS had them.
    vec3 sea = col;
    if (uIllus_ > 0.0) {
      float g = 1.0 - vUV.y;                      // CSS 0% = top of the screen
      vec3 base = g < 0.5
        ? mix(vec3(0.482, 0.635, 0.675), vec3(0.373, 0.529, 0.580), g * 2.0)
        : mix(vec3(0.373, 0.529, 0.580), vec3(0.267, 0.427, 0.490), (g - 0.5) * 2.0);
      vec2 cu = vec2(vUV.x, g);
      base = mix(base, vec3(1.000, 0.941, 0.824), 0.18 * (1.0 - smoothstep(0.0, 0.55, length((cu - vec2(0.22, 0.28)) / vec2(0.62, 0.52)))));
      base = mix(base, vec3(0.314, 0.510, 0.608), 0.16 * (1.0 - smoothstep(0.0, 0.60, length((cu - vec2(0.78, 0.70)) / vec2(0.62, 0.52)))));
      base = mix(base, vec3(1.000, 0.863, 0.667), 0.06 * (1.0 - smoothstep(0.0, 0.70, length((cu - vec2(0.50, 0.50)) / vec2(0.62, 0.52)))));
      sea = base;
    }

    if (uHasTile > 0.5) {
      float u = (lon - uTileBounds.x) / (uTileBounds.y - uTileBounds.x);
      float v = (uTileBounds.w - lat) / (uTileBounds.w - uTileBounds.z);
      if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0) {
        // feather the tile edge so the higher-resolution inset never reads as
        // a rectangle pasted over the world
        float e = min(min(u, 1.0 - u), min(v, 1.0 - v));
        float k = uTileMix * smoothstep(0.0, 0.03, e);
        col     = mix(col,     texture(uTile, vec2(u, v)).rgb,          k);
        blurred = mix(blurred, textureLod(uTile, vec2(u, v), 5.0).rgb,  k);
      }
    }

    // painted sea replaces the relief at world scale, then the country tint
    col = mix(col, sea, uIllus_);
    vec4 land = texture(uIllus, worldUV);
    col = mix(col, land.rgb, land.a * uTint);
    blurred = mix(blurred, land.rgb, land.a * uTint * 0.6);

    // 1. colour grade -- sepia(.12) saturate(1.06) contrast(1.04) brightness(1.02)
    if (uGrade > 0.0) {
      vec3 g = sepia(col, 0.12 * uGrade);
      g = mix(vec3(luma(g)), g, mix(1.0, 1.06, uGrade));
      g = (g - 0.5) * mix(1.0, 1.04, uGrade) + 0.5;
      g *= mix(1.0, 1.02, uGrade);
      col = clamp(g, 0.0, 1.0);
    }
    // 4. halation -- brightness(.55) contrast(1.9) sepia(1) saturate(2.2), screened
    if (uHalo > 0.0) {
      vec3 hl = blurred * 0.55;
      hl = clamp((hl - 0.5) * 1.9 + 0.5, 0.0, 1.0);
      hl = sepia(hl, 1.0);
      hl = clamp(mix(vec3(luma(hl)), hl, 2.2), 0.0, 1.0);
      col = mix(col, screenB(col, hl), 0.46 * uHalo);
    }
  }

  // 2. tone -- multiply #0b3742
  if (uTone > 0.0) col = mix(col, col * vec3(0.043, 0.216, 0.259), 0.28 * uTone);

  // 3. haze -- colour-dodge two warm pools over #2a180a
  if (uHaze > 0.0) {
    float d1 = length((vUV - vec2(0.30, 0.60)) / vec2(0.55, 0.60));
    float d2 = length((vUV - vec2(0.72, 0.35)) / vec2(0.50, 0.55));
    vec3 pools = vec3(0.165, 0.094, 0.039);                       // #2a180a
    pools += vec3(0.329, 0.180, 0.055) * 0.70 * (1.0 - smoothstep(0.0, 0.70, d1));
    pools += vec3(0.290, 0.157, 0.047) * 0.60 * (1.0 - smoothstep(0.0, 0.70, d2));
    col = mix(col, dodge(col, pools * uHaze), 1.0);
  }

  // 5. vignette -- broad edge darkening, stronger in the corners. This, the
  // frame and the scanline arc are what read as a curved tube; the picture
  // itself is deliberately NOT warped (warping it magnifies the map, which
  // changes the framing the site already settled on).
  if (uVignette > 0.0) {
    vec2 q = abs(vUV - 0.5) * 2.0;
    float r = pow(pow(q.x, 3.0) + pow(q.y, 3.0), 1.0 / 3.0);   // superellipse
    col *= 1.0 - uVignette * smoothstep(0.55, 1.30, r);        // broad edge
    col *= 1.0 - uVignette * 1.6 * smoothstep(0.95, 1.60, r);  // corner falloff
    // The bezel. The site sells a curved tube with a frame, a recess and a
    // corner falloff rather than by warping the picture -- warping samples
    // toward the centre, which MAGNIFIES the map and silently changes the
    // framing every country was tuned to. Same choice here.
    float rr = pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25);       // rounded rectangle
    col = mix(col, col * 0.55, smoothstep(0.90, 0.985, rr));   // recess
    col = mix(col, vec3(0.071, 0.063, 0.051), smoothstep(0.980, 1.002, rr));
  }

  // 6. scanlines -- arced upward near the top, downward near the bottom
  if (uScan > 0.0) {
    float arc = 14.0 * (1.0 - cos((vUV.x - 0.5) * PI)) * (vUV.y - 0.5);
    float line = 0.5 + 0.5 * cos((vUV.y * uRes.y + arc) * PI);
    col *= 1.0 - uScan * 0.1 * line;
  }

  // 7. grain + phosphor noise
  if (uGrain > 0.0) {
    float n = hash(gl_FragCoord.xy + uSeed) - 0.5;
    col += n * uGrain * 0.14;
    float ph = 0.5 + 0.5 * cos(gl_FragCoord.x * PI * 0.6667);
    col *= 1.0 - uGrain * 0.1 * ph * 0.1;
  }

  frag = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

// The film recipe, lifted from the site's own :root custom properties. `off` is
// what phase 2 runs with -- prove the renderer first, then add these.
export const FILM_ON  = { grade: 1, tone: 1, haze: 1, halo: 1, vignette: 0.2, scan: 0.1, grain: 0.14 };
export const FILM_OFF = { grade: 0, tone: 0, haze: 0, halo: 0, vignette: 0,   scan: 0,   grain: 0 };

export function createTerrain(gl) {
  const prog = program(gl, FULLSCREEN_VS, FS);
  const u = n => gl.getUniformLocation(prog, n);
  const U = {
    res: u("uRes"), lon: u("uLon"), y: u("uY"), zoom: u("uZoom"),
    world: u("uWorld"), illus: u("uIllus"), tile: u("uTile"),
    illusMix: u("uIllus_"), tint: u("uTint"),
    bounds: u("uTileBounds"), hasTile: u("uHasTile"), mix: u("uTileMix"),
    grade: u("uGrade"), tone: u("uTone"), haze: u("uHaze"), halo: u("uHalo"),
    vignette: u("uVignette"), scan: u("uScan"), grain: u("uGrain"), seed: u("uSeed")
  };
  const vao = gl.createVertexArray();           // empty, but required in WebGL2
  const cache = new Map();                      // url -> {tex,w,h}, reused
  let world = null, illus = null, tile = null, bounds = [0, 0, 0, 0], mix = 0, illusMix = 1, tint = 0.30;
  let film = { ...FILM_OFF }, seed = 0;

  const api = {
    async setWorld(url) { world = await get(url); },
    async setIllustrated(url) { illus = await get(url); },
    // How much of the illustrated atlas shows. 1 at world scale; it gives way to
    // the photographic tile as the camera comes in, which is the same hand-off
    // the site makes with its --geo ramp.
    get illustrated() { return illusMix; },
    set illustrated(v) { illusMix = v; },
    get tint() { return tint; },
    set tint(v) { tint = v; },
    async setTile(url, b) {
      if (!url) { tile = null; mix = 0; return; }
      tile = await get(url); bounds = b; mix = 1;
    },
    get film() { return { ...film }; },
    set film(v) { film = { ...FILM_OFF, ...v }; },
    set seed(v) { seed = v; },
    // Textures are cached by URL and never re-decoded or re-uploaded, so
    // returning to a country already visited costs nothing.
    get cacheSize() { return cache.size; },
    get cached() { return [...cache.keys()]; },
    has(url) { return cache.has(url); },
    preload(url) { return get(url); },
    dispose(url) { const t = cache.get(url); if (t) { gl.deleteTexture(t.tex); cache.delete(url); } },
    disposeAll() { for (const [k, t] of cache) gl.deleteTexture(t.tex); cache.clear(); world = tile = null; },

    draw(cam, w, h) {
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.lon, cam.lon);
      gl.uniform1f(U.y, Math.log(Math.tan(Math.PI / 4 + cam.lat * Math.PI / 360)));
      gl.uniform1f(U.zoom, cam.zoom);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, world ? world.tex : null);
      gl.uniform1i(U.world, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tile ? tile.tex : null);
      gl.uniform1i(U.tile, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, illus ? illus.tex : null);
      gl.uniform1i(U.illus, 2);
      gl.uniform1f(U.illusMix, illus ? illusMix : 0);
      gl.uniform1f(U.tint, illus ? tint : 0);
      gl.uniform4f(U.bounds, bounds[0], bounds[1], bounds[2], bounds[3]);
      gl.uniform1f(U.hasTile, tile ? 1 : 0);
      gl.uniform1f(U.mix, mix);
      gl.uniform1f(U.grade, film.grade); gl.uniform1f(U.tone, film.tone);
      gl.uniform1f(U.haze, film.haze);   gl.uniform1f(U.halo, film.halo);
      gl.uniform1f(U.vignette, film.vignette);
      gl.uniform1f(U.scan, film.scan);   gl.uniform1f(U.grain, film.grain);
      gl.uniform1f(U.seed, seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
  return api;

  async function get(url) {
    if (cache.has(url)) return cache.get(url);
    // in-flight de-duplication: two calls for the same url share one decode
    const p = loadTexture(gl, url).then(t => { cache.set(url, t); return t; });
    cache.set(url, p);
    const t = await p;
    cache.set(url, t);
    return t;
  }
}
