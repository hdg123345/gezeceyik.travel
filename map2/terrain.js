// The terrain layer. One draw call, one full-screen triangle.
//
// The old engine redrew a 2D canvas from a JPEG mip pyramid on every camera
// "commit" (293 drawImage calls per commit) and rode a CSS transform between
// commits -- which is why the map smeared mid-flight. Here the projection is
// per-pixel in the fragment shader, so every frame is exact at its own zoom and
// there is nothing to stretch.
import { program, FULLSCREEN_VS, loadTexture } from "./gl.js";

const FS = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 frag;

uniform vec2  uRes;        // drawing buffer size, px
uniform float uLon;        // camera centre longitude, degrees
uniform float uY;          // camera centre, mercator y (radians)
uniform float uZoom;       // span = 6.5/uZoom radians of longitude
uniform sampler2D uWorld;
uniform sampler2D uTile;
uniform vec4  uTileBounds; // lon0, lon1, lat0, lat1
uniform float uHasTile;    // 0 or 1
uniform float uTileMix;    // crossfade 0..1

const float PI = 3.141592653589793;

float yToLat(float y) { return degrees(2.0 * atan(exp(y)) - PI * 0.5); }

void main() {
  // screen -> radians, about the camera centre
  float spanX = 6.5 / uZoom;                 // radians of longitude across
  float radPerPx = spanX / uRes.x;
  vec2 fromCentre = (vUV * uRes) - uRes * 0.5;
  float lonRad = radians(uLon) + fromCentre.x * radPerPx;
  float merY   = uY - fromCentre.y * radPerPx;   // +y is up in mercator

  float lat = yToLat(merY);
  float lon = degrees(lonRad);
  // wrap longitude into -180..180 so the world texture repeats cleanly
  lon = mod(lon + 180.0, 360.0) - 180.0;

  if (lat > 85.0 || lat < -85.0) { frag = vec4(0.047, 0.043, 0.035, 1.0); return; }

  vec2 worldUV = vec2((lon + 180.0) / 360.0, (90.0 - lat) / 180.0);
  vec3 col = texture(uWorld, worldUV).rgb;

  if (uHasTile > 0.5) {
    float u = (lon - uTileBounds.x) / (uTileBounds.y - uTileBounds.x);
    float v = (uTileBounds.w - lat) / (uTileBounds.w - uTileBounds.z);
    if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0) {
      vec3 t = texture(uTile, vec2(u, v)).rgb;
      // feather the tile edge so it never shows as a rectangle -- the exact
      // artefact that made raising the old engine's vector opacity impossible
      float e = min(min(u, 1.0 - u), min(v, 1.0 - v));
      col = mix(col, t, uTileMix * smoothstep(0.0, 0.03, e));
    }
  }
  frag = vec4(col, 1.0);
}`;

export function createTerrain(gl) {
  const prog = program(gl, FULLSCREEN_VS, FS);
  const u = n => gl.getUniformLocation(prog, n);
  const U = {
    res: u("uRes"), lon: u("uLon"), y: u("uY"), zoom: u("uZoom"),
    world: u("uWorld"), tile: u("uTile"),
    bounds: u("uTileBounds"), hasTile: u("uHasTile"), mix: u("uTileMix")
  };
  const vao = gl.createVertexArray();           // empty, but required in WebGL2
  const cache = new Map();                      // url -> {tex,w,h}, reused
  let world = null, tile = null, bounds = [0, 0, 0, 0], mix = 0;

  return {
    async setWorld(url) { world = await get(url); },
    async setTile(url, b) {
      if (!url) { tile = null; mix = 0; return; }
      tile = await get(url); bounds = b; mix = 1;
    },
    get tileMix() { return mix; },
    set tileMix(v) { mix = v; },
    // Textures are cached by URL and never re-decoded or re-uploaded. Switching
    // back to a country already visited costs nothing.
    get cacheSize() { return cache.size; },
    dispose(url) { const t = cache.get(url); if (t) { gl.deleteTexture(t.tex); cache.delete(url); } },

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
      gl.uniform4f(U.bounds, bounds[0], bounds[1], bounds[2], bounds[3]);
      gl.uniform1f(U.hasTile, tile ? 1 : 0);
      gl.uniform1f(U.mix, mix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  async function get(url) {
    if (cache.has(url)) return cache.get(url);
    const t = await loadTexture(gl, url);
    cache.set(url, t);
    return t;
  }
}
