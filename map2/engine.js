// The public interface. The site talks to THIS and nothing else -- it never
// sees a shader, a texture or a camera internal.
//
//   const map = await createMapEngine(canvas);
//   map.enter("china");  map.enter("world");  map.destroy();
//
// Rendering is EVENT-DRIVEN: frames are scheduled only while the camera is
// moving or a crossfade is running. A parked map schedules no frames at all,
// which is what the old engine could not do (it cost ~half a GPU core whenever
// anything on the page animated).
import { createGL } from "./gl.js";
import { createCamera } from "./camera.js";
import { createTerrain } from "./terrain.js";
import { COUNTRIES } from "./countries.js";

export async function createMapEngine(canvas, opts = {}) {
  const gl = createGL(canvas);
  const terrain = createTerrain(gl);
  const cam = createCamera(COUNTRIES.world.camera);
  const listeners = new Set();
  let active = "world";
  let raf = 0, destroyed = false, dpr = Math.min(2, window.devicePixelRatio || 1);
  let frames = 0, lastFpsAt = performance.now(), fps = 0;

  await terrain.setWorld(COUNTRIES.world.texture);

  function size() {
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return [w, h];
  }

  function drawOnce() {
    const [w, h] = size();
    terrain.draw(cam.get(), w, h);
    frames++;
    const now = performance.now();
    if (now - lastFpsAt >= 500) { fps = Math.round(frames * 1000 / (now - lastFpsAt)); frames = 0; lastFpsAt = now; }
  }

  // ONE loop, started on demand and stopped the moment nothing needs it.
  function pump() {
    if (destroyed) return;
    raf = 0;
    const needMore = cam.tick(performance.now());
    drawOnce();
    if (needMore) schedule();
  }
  function schedule() { if (!raf && !destroyed) raf = requestAnimationFrame(pump); }

  const api = {
    get active() { return active; },
    get fps() { return fps; },
    get camera() { return cam.get(); },
    get running() { return raf !== 0; },
    get textures() { return terrain.cacheSize; },

    async enter(key, ms) {
      const C = COUNTRIES[key];
      if (!C) throw new Error("unknown destination: " + key);
      // Assets are prepared BEFORE the flight starts, never during it.
      if (C.texture && key !== "world") await terrain.setTile(C.texture, C.bounds);
      else await terrain.setTile(null);
      active = key;
      cam.flyTo(C.camera, ms == null ? 1900 : ms, () => emit("arrived", key));
      emit("entering", key);
      schedule();
      return api;
    },

    // Prepare a destination's texture without moving. Hover calls this.
    async prefetch(key) {
      const C = COUNTRIES[key];
      if (C && C.texture && key !== "world") { const t = terrain; await t.setTile(C.texture, C.bounds); await t.setTile(null); }
    },

    redraw() { schedule(); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; listeners.clear();
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    }
  };

  function emit(type, key) { listeners.forEach(fn => { try { fn({ type, key }); } catch (e) {} }); }

  window.addEventListener("resize", () => schedule(), { passive: true });
  drawOnce();
  return api;
}
