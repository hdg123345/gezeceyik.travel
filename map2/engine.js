// The public interface AND the one transition controller (phases 1, 6, 9, 10).
// The site talks to THIS and nothing else -- it never sees a shader, a texture,
// a camera internal or a WebGL call.
//
//   const map = await createMapEngine(stage);
//   await map.enter("china");   await map.home();   map.destroy();
//
// ONE rendering lifecycle. `pump` is the only requestAnimationFrame in the
// engine, `schedule` the only thing that can start it, and it stops the moment
// no subsystem needs another frame. A parked map schedules nothing at all --
// which is the thing the old engine could not do: its CSS keyframes (landmark
// bob 0->-2px forever, film flicker 7s/13s/37s, scanline roll 12s) kept the
// compositor at roughly half a GPU core whenever anything on the page animated.
import { createGL } from "./gl.js";
import { createCamera } from "./camera.js";
import { createTerrain, FILM_ON, FILM_OFF } from "./terrain.js";
import { createOverlay } from "./overlay.js";
import { createInput } from "./input.js";
import { COUNTRIES, DESTINATIONS, ORIGIN, ILLUSTRATED } from "./countries.js";
import { fitZoom, centreOf } from "./project.js";

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export async function createMapEngine(stage, opts = {}) {
  // Two stacked canvases: terrain on the GPU, annotation on a 2D context.
  const glCanvas = document.createElement("canvas");
  const uiCanvas = document.createElement("canvas");
  for (const c of [glCanvas, uiCanvas]) {
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    stage.appendChild(c);
  }
  uiCanvas.style.pointerEvents = "none";
  if (getComputedStyle(stage).position === "static") stage.style.position = "relative";

  const gl = createGL(glCanvas);
  const terrain = createTerrain(gl);
  const overlay = createOverlay(uiCanvas);
  const cam = createCamera(COUNTRIES.world.camera);
  const listeners = new Set();

  let active = "world";
  let raf = 0, destroyed = false;
  // Virtual clock. Null means "use the real one". The test bench drives it so a
  // flight can be rendered frame by frame and timed, which is the only honest
  // way to measure cost in an embedded preview: that pane throttles rAF hard
  // (a 1900 ms flight drew 6 frames), so observed fps there means nothing.
  let clock = null;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let frames = 0, lastFpsAt = performance.now(), fps = 0, drawn = 0;
  let lang = opts.lang || "tr";
  let layers = { labels: true, landmarks: true, markers: true, routes: true, ...(opts.layers || {}) };
  let route = null, planeT = null, planeFrom = 0, planeDur = 0;
  let film = opts.film === false ? { ...FILM_OFF } : { ...FILM_ON };
  let atlas = opts.atlas !== false;        // false = bare relief, no painted sea or tint
  terrain.film = film;

  await Promise.all([
    terrain.setWorld(COUNTRIES.world.texture),
    terrain.setIllustrated(ILLUSTRATED)
  ]);

  // ---------------------------------------------------------------- sizing
  // Framing comes from each country's geographic extent and the live viewport,
  // not from a zoom number that happens to look right on one screen.
  function cssSize() { return [stage.clientWidth || 1, stage.clientHeight || 1]; }
  function cameraFor(key) {
    const C = COUNTRIES[key];
    if (!C.extent) return { ...C.camera };
    const [w, h] = cssSize();
    return { ...centreOf(C.extent), zoom: fitZoom(C.extent, w, h, C.fill) };
  }

  // ------------------------------------------------------------ one render
  function drawOnce() {
    const [cw, ch] = cssSize();
    const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
    if (glCanvas.width !== bw || glCanvas.height !== bh) { glCanvas.width = bw; glCanvas.height = bh; }
    const c = cam.get();
    // The illustrated atlas rules at world scale and hands over to the
    // photographic tile as the camera comes in -- the same trade the site makes
    // with its --geo ramp, which runs 0.30 -> 0.78 across the same approach.
    const approach = smoothstep(1.7, 4.6, c.zoom);     // 0 at world, 1 in a country
    terrain.illustrated = atlas ? 1 - approach : 0;     // painted sea -> real relief
    // The tint falls AWAY as the camera comes in. The site can afford to raise
    // its fill opacity to 0.78 close up because it has province polygons under
    // it carrying variety; one flat country tint at that strength just paints
    // the whole frame tan and throws away the photographic tile, which is the
    // only reason the tile exists. Measured: at 0.78 the Netherlands rendered
    // as a single uniform colour with no terrain visible at all.
    terrain.tint = atlas ? 0.30 - 0.19 * approach : 0;
    terrain.draw(c, bw, bh);
    overlay.draw(c, cw, ch, dpr, {
      country: COUNTRIES[active], lang,
      labels: layers.labels, landmarks: layers.landmarks, markers: layers.markers,
      route: layers.routes ? route : null, planeT
    });
    frames++; drawn++;
    const now = performance.now();
    if (now - lastFpsAt >= 500) { fps = Math.round(frames * 1000 / (now - lastFpsAt)); frames = 0; lastFpsAt = now; }
  }

  // The ONE loop. Started on demand, stopped the instant nothing needs it.
  function pump() {
    if (destroyed) return;
    raf = 0;
    const now = clock == null ? performance.now() : clock;
    let more = cam.tick(now);
    if (planeDur) {                       // the aeroplane rides the same clock
      const t = (now - planeFrom) / planeDur;
      planeT = Math.min(1, t);
      if (t < 1) more = true; else planeDur = 0;
    }
    terrain.seed = (now * 0.06) | 0;      // grain re-rolls only on frames we draw
    drawOnce();
    if (more) schedule();
  }
  function schedule() { if (!raf && !destroyed) raf = requestAnimationFrame(pump); }

  const input = createInput(stage, cam, schedule, {
    onClick(x, y) {
      const [w, h] = cssSize();
      const hit = overlay.hitTest(cam.get(), w, h, x, y, COUNTRIES[active]);
      if (hit) emit("marker", active, hit);
    }
  });

  // --------------------------------------------------- transition controller
  // Every camera move in the engine goes through `go`. There is exactly one of
  // these; no caller anywhere starts its own animation.
  function go(key, ms, done) {
    active = key;
    cam.flyTo(cameraFor(key), ms, info => {
      // A flight cut short by the next one must not announce an arrival.
      if (info && info.interrupted) { if (done) done({ interrupted: true }); return; }
      emit("arrived", key);
      if (done) done();
    }, clock == null ? performance.now() : clock);
    emit("entering", key);
    schedule();
  }

  const api = {
    get active() { return active; },
    get fps() { return fps; },
    get camera() { return cam.get(); },
    get running() { return raf !== 0; },
    get textures() { return terrain.cacheSize; },
    get framesDrawn() { return drawn; },
    get artReady() { return overlay.artReady; },
    get artCount() { return overlay.artCount; },
    get destinations() { return DESTINATIONS.slice(); },
    get layers() { return { ...layers }; },
    get film() { return { ...film }; },

    // Fly to a destination. The texture is uploaded BEFORE the flight starts,
    // never during it -- a decode mid-flight is a dropped frame you cannot undo.
    async enter(key, ms) {
      const C = COUNTRIES[key];
      if (!C) throw new Error("unknown destination: " + key);
      if (key === "world") return api.home(ms);
      await terrain.setTile(C.texture, C.bounds);
      const target = cameraFor(key);
      route = { to: [target.lon, target.lat], key };
      const dur = ms == null ? 1900 : ms;
      planeFrom = clock == null ? performance.now() : clock; planeDur = dur; planeT = 0;
      return new Promise(res => go(key, dur, res));
    },

    async home(ms) {
      await terrain.setTile(null);
      route = null; planeT = null; planeDur = 0;
      return new Promise(res => go("world", ms == null ? 1900 : ms, res));
    },

    // Prepare a destination's texture without moving. Hover or idle calls this.
    async prefetch(key) {
      const C = COUNTRIES[key];
      if (C && C.texture && key !== "world" && !terrain.has(C.texture)) await terrain.preload(C.texture);
    },

    setLang(l) { lang = l; schedule(); },
    // Off = bare satellite relief, no painted sea and no country tint. The
    // projection check needs it, and it is a useful way to see what the
    // illustration is actually sitting on.
    setAtlas(on) { atlas = !!on; schedule(); },
    get atlas() { return atlas; },
    setLayers(v) { layers = { ...layers, ...v }; schedule(); },
    // Film effects, one scalar each, so each layer's cost can be measured alone.
    setFilm(v) { film = v === true ? { ...FILM_ON } : v === false ? { ...FILM_OFF } : { ...film, ...v }; terrain.film = film; schedule(); },
    setCamera(v) { cam.set(v); schedule(); },
    resize() { dpr = Math.min(2, window.devicePixelRatio || 1); if (active !== "world") cam.set(cameraFor(active)); schedule(); },

    redraw() { schedule(); },

    // --- measurement surface -------------------------------------------------
    // Advance the engine by dt ms and render exactly one frame, synchronously.
    // Returns whether the camera still has somewhere to go.
    step(dt) {
      if (clock == null) clock = performance.now();
      clock += dt;
      let more = cam.tick(clock);
      if (planeDur) { const t = (clock - planeFrom) / planeDur; planeT = Math.min(1, t); if (t < 1) more = true; else planeDur = 0; }
      terrain.seed = (clock * 0.06) | 0;
      drawOnce();
      return more;
    },
    // Hand the clock back to the browser.
    realtime() { clock = null; },

    // True GPU time for the terrain pass, straight from the driver. Needed
    // because gl.finish() does NOT block on the real GPU in Chrome -- WebGL
    // commands are forwarded to the GPU process, so a finish() timing loop
    // reported 0.003 ms for 150 full-screen passes, which is not physical.
    gpuBench(n = 200) {
      const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      if (!ext) return Promise.resolve(null);
      const [cw, ch] = cssSize();
      const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
      const q = gl.createQuery();
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      for (let i = 0; i < n; i++) terrain.draw(cam.get(), bw, bh);
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      gl.flush();
      return new Promise(res => {
        const poll = () => {
          if (gl.getParameter(ext.GPU_DISJOINT_EXT)) { gl.deleteQuery(q); return res(null); }
          if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return setTimeout(poll, 4);
          const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
          gl.deleteQuery(q);
          res({ msPerFrame: +(ns / 1e6 / n).toFixed(4), frames: n, pixels: bw * bh });
        };
        setTimeout(poll, 4);
      });
    },
    // Cost of one frame of THIS scene, CPU and GPU, with nothing else running.
    // gl.finish() makes the CPU figure include the GPU work it submitted.
    bench(n = 120, dt = 16.7) {
      const was = clock; if (clock == null) clock = performance.now();
      api.step(0); gl.finish();                       // warm the pipeline
      const t0 = performance.now();
      for (let i = 0; i < n; i++) api.step(dt);
      gl.finish();
      const ms = (performance.now() - t0) / n;
      clock = was;
      return { msPerFrame: +ms.toFixed(3), impliedFps: Math.round(1000 / ms), frames: n };
    },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    // Phase 7: everything this engine allocated, released.
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      listeners.clear();
      input.destroy();
      window.removeEventListener("resize", onResize);
      overlay.clear();
      terrain.disposeAll();
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
      glCanvas.remove(); uiCanvas.remove();
    }
  };

  function emit(type, key, data) { listeners.forEach(fn => { try { fn({ type, key, data }); } catch (e) {} }); }
  function onResize() { api.resize(); }
  window.addEventListener("resize", onResize, { passive: true });

  drawOnce();
  return api;
}

export { COUNTRIES, DESTINATIONS, ORIGIN };
