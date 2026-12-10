> **REMOVED 2026-12-04.** The v2 engine (`map2/`, `map2.html`,
> `illustrated-world.png`, `tools/make-illustrated-world.mjs`) was deleted in the
> simplification pass, so the project has exactly one map implementation. This
> document is kept as the record of the measurements and the decision behind it.
> To recover the engine: `git checkout checkpoint-before-simplification -- map2 map2.html illustrated-world.png tools/make-illustrated-world.mjs`

# Map engine v2 — architecture

Built from zero in `map2/`, isolated from the site. The old engine is untouched
and still the one the website runs. 1,132 lines across eight modules, plus one
build tool and one baked texture.

---

## 1. What the old engine actually was

Worth stating because four briefs in a row assumed otherwise: **there is no
Three.js, no React Three Fiber, no WebGL and no GSAP in the Gezeceyik website.**
Checked again this round — `grep -c "three\|@react-three\|gsap\|ScrollTrigger"`
is zero. The old map is:

| piece | how it was built |
|---|---|
| terrain | a 2D `<canvas>`, `drawImage` from a JPEG mip pyramid, redrawn per camera "commit" |
| countries | topojson → **d3-geo** → ~241 SVG `<path>` fills, path strings regenerated per commit |
| provinces, rivers, lakes, cities | more SVG, from a 0.5–1.5 MB GeoJSON fetched per country |
| landmarks | 46 live `<svg>` groups, each running a CSS keyframe (`lmBob`) for ever |
| camera | scroll position → CSS custom properties → a CSS transform on `#world-map-cam` between commits |
| the vintage look | 11 stacked full-screen layers, **two of them `backdrop-filter`** |

So the things usually blamed — shader compilation, texture uploads, duplicate
`ScrollTrigger`s — were never possible. The real costs, from a 18,969-sample
profile: **~13% of CPU inside d3-geo** regenerating path strings, long tasks of
**235 ms (Netherlands) / 522 ms (Thailand) / 617 ms (China)**, and a compositor
bill of roughly **half a GPU core whenever anything on the page animated**,
because those 11 layers recomposited whether or not the map had moved.

One more measured symptom: the commit/transform split stretched a cached raster
between commits, so the map **smeared mid-flight** — edge energy 14.8 settled →
**5.5 while moving** → 15.1 once it settled again.

---

## 2. Choosing the technology

The brief asked for the simplest architecture that delivers the required look,
and specifically not to reach for Three.js out of habit.

| option | verdict |
|---|---|
| Three.js | A scene graph, materials, lights, raycasting and a 600 kB dependency, to draw **one textured plane**. Rejected — all of it unused weight. |
| React Three Fiber | Everything above, plus React reconciliation on a site that has no React at all. Rejected. |
| Canvas 2D geography | What the old engine already was. The failure was recomputing geometry per frame; a faster 2D canvas does not fix that. Rejected. |
| **Pre-rendered geographic layers** | The illustrated world never changes. It is an *illustration*, so it can be a texture. **Adopted** — this is what removes d3-geo entirely. |
| **Raw WebGL2 for the camera** | The map is a projection of flat images. A fragment shader does the projection per pixel, exactly, at any zoom. **Adopted** — ~70 lines, no dependency. |

Final shape: **a pre-baked illustrated atlas + a WebGL2 fragment shader for the
projection and the film grade + one 2D canvas for annotation.** No framework, no
new dependency, nothing added to the site's bundle but one 371 kB PNG.

---

## 3. The ten responsibilities

| # | responsibility | lives in | lines |
|---|---|---|---|
| 1 | world map renderer | `terrain.js` | — |
| 2 | country map renderer | `terrain.js` (same draw call, a second texture) | 273 |
| 3 | geographic data | `countries.js` | 139 |
| 4 | camera and viewport | `camera.js` + `project.js` | 103 |
| 5 | **transition controller** | `engine.js` — `go()`, and nothing else moves the camera | 273 |
| 6 | city labels and landmarks | `overlay.js` | 198 |
| 7 | routes and aeroplane | `overlay.js` | — |
| 8 | vintage effects | `terrain.js` fragment shader | — |
| 9 | asset loading and caching | `terrain.js` texture cache, keyed by URL | — |
| 10 | disposal and lifecycle | `engine.js` — `destroy()` | — |

`gl.js` (67) is context/program/texture plumbing with nothing map-specific.
`input.js` (79) is drag and wheel. `art.js` (789) is the 46 landmark
illustrations lifted verbatim from the old engine — drawn assets, not
architecture.

**There is no separate transition module on purpose.** Phase 6 asks for one
central transition controller; `engine.go()` *is* that controller, and putting
it behind another file would add a hop and a second place to look without
adding a guarantee.

## One rendering lifecycle

```
schedule() ──► requestAnimationFrame(pump) ──► pump()
                                                 │
                              cam.tick() ───────►├─ needs another frame?
                              plane tick ───────►│
                                                 ├─ terrain.draw()   (GPU)
                                                 ├─ overlay.draw()   (2D)
                                                 └─ if (more) schedule()
```

`pump` is the only `requestAnimationFrame` in the engine and `schedule` the only
thing that can start it. **When nothing is moving, no frame is scheduled at all**
— the HUD reads `idle (0 frames)` and `framesDrawn` stops climbing. That is the
property the old engine could not have: its CSS keyframes ran for ever.

`step(dt)` renders one frame synchronously against a virtual clock. It exists
because the embedded preview pane throttles rAF hard (a 1900 ms flight drew
**6 frames**), so observed fps there is meaningless and every measurement below
drives the clock instead.

---

## 4. The illustrated atlas

`tools/make-illustrated-world.mjs` bakes the Gezeceyik world into one
equirectangular PNG: **4096×2048, 371 kB, alpha = land**. It decodes topojson in
~30 lines (no library), colours the 241 countries with the site's own twelve
tints by greedy adjacency colouring, and scanline-fills them — equirectangular is
a linear map, so no projection maths is needed.

Checks the tool prints: **12/12 tints used, 0 neighbours sharing a tint.**

Two defects found and fixed while baking:
- rings crossing the antimeridian produced a 358°-wide horizontal edge and the
  fill painted **bands across the whole map**; fixed by unwrapping each ring's
  longitudes into one continuous run.
- transparent pixels left black ringed every coastline with a **dark fringe**
  once mipmapped; fixed by pre-filling the ocean's RGB with the sea colour.

The shader then composites the way the site's CSS does: painted sea in screen
space (the same three-stop gradient and three pools), the country tint over it at
the site's own `fill-opacity`, and the photographic tile taking over as the
camera comes in.

One deliberate deviation: the site raises that opacity to **0.78** close up
because it has province polygons underneath carrying variety. v2 has none, and at
0.78 the Netherlands rendered as **a single flat tan rectangle with no terrain
visible at all**. Here the tint falls *away* instead — 0.30 at world scale down
to 0.11 in a country — so the photographic tile carries the close-up, which is
the only reason that tile exists.

---

## 5. Does it look like Gezeceyik?

Mean colour of the map area, live site vs v2, same scene:

| | mean RGB | warmth (R−B) |
|---|---|---|
| live site | 110, 124, 117 | −7 |
| v2 | 108, 124, 116 | −8 |

Within 2 units of mean RGB and 1 of warmth. The one real difference is contrast
range (live 33–191, v2 2–255): the site's `--vf-softness: 0.22px` blur clips both
ends, v2 does not.

The full film chain — sepia/saturate/contrast/brightness grade, teal multiply,
warm colour-dodge haze, halation, vignette, bezel, curved scanlines, grain — is
arithmetic inside the single draw call that was already running. **No extra
layers, no extra passes, no `backdrop-filter`.**

---

## 6. Measurements

M1 Max, ANGLE Metal renderer, real GPU (confirmed via
`WEBGL_debug_renderer_info`). GPU figures from
`EXT_disjoint_timer_query_webgl2`, median of 5 runs of 200 frames each.

`gl.finish()` is **not** used for timing: in Chrome it does not block on the real
GPU, and a finish()-based loop reported 0.003 ms for 150 full-screen passes,
which is not physical.

### Cost per layer, world view

| layer | GPU ms/frame |
|---|---|
| bare terrain | 0.0193 |
| + the entire vintage film chain | 0.0258 |

**The whole film costs +0.0065 ms of GPU time** — 0.04% of a 16.7 ms frame. No
individual film layer is above the measurement floor (±0.004 ms).

| annotation layer | CPU ms/frame |
|---|---|
| terrain pass alone | 0.002 |
| + 25 city labels | 0.085 |
| + 46 landmark illustrations | 0.224 |
| + markers and routes (everything) | 0.220 |

### Repeated navigation — 10 passes of World→NL→World→TH→World→CN→World

| | |
|---|---|
| transitions | **60**, 0 failures |
| main-thread long tasks | **0** (old engine: 8 on a single China entry, worst 212 ms) |
| ms/frame, Netherlands | 0.063 |
| ms/frame, Thailand / China | 0.1 |
| ms/frame, world (heaviest — 46 landmarks) | 0.3, worst frame 0.8 |
| first pass → last pass | 0.34 → 0.19 ms/frame (**−0.15, it got faster**) |
| JS heap | 2.5 → 2.9 MB |
| textures cached | 5, saturated — nothing re-decoded |
| rAF after the run | **stopped** |

### Other tests

- **Switch ×12** (country → country, never via the world): median 0.1 ms/frame,
  heap 2.4 → 2.7 MB, textures 5, 0 failures.
- **Reverse ×3** (enter, then reverse mid-flight, 9 times): **9/9 settled on the
  world camera**, byte-identical frame counts across passes.
- **Destroy ×5**: heap 3.7 → **2.6 MB**, 2 canvases left (the live engine's),
  live engine parked.
- **Projection check**: the GPU pixel at ten cities vs the source texel there —
  **10/10 agree**, so a label drawn by the CPU lands on the terrain pixel it
  names.
- **Interaction**: drag pans (−200,+80 px → +51.7° east, +17.7° north), wheel
  zooms 1.616× anchored at the cursor. 0 GL errors, 0 console errors.

### Framing across screen sizes

Zoom is derived from each country's geographic extent and the live viewport, not
stored as a number that happens to look right on one screen. At 16:9 it
reproduces the values the site already uses:

| | derived | site uses |
|---|---|---|
| Netherlands | 26.14 | 26 |
| Thailand | 8.06 | 8 |
| China | 5.28 | 5.3 |

At 1440×900 the same countries come out at 34.85 / 8.95 / 5.87 — it adapts.

---

## 7. Defects found and fixed while testing

1. **The world rendered upside down.** The fragment shader treated screen-space
   +y as downward; in clip space it is up. Shipped in the previous increment and
   not caught, because that increment was signed off on a screenshot of China,
   where the error is far less obvious than on a world map.
2. **An interrupted flight never settled its promise.** `flyTo` replaced an
   in-flight move without calling the old `onDone`, so any caller awaiting an
   interrupted `enter()` hung for ever. Now the stale callback is settled with
   `{interrupted: true}`, and an interrupted flight no longer emits `arrived`.
3. Antimeridian banding and coastline fringing in the baked atlas (section 4).

---

## 8. The interface the site will use (phase 10)

The website never sees a shader, a texture, a camera internal or a WebGL call.

```js
const map = await createMapEngine(stageElement);

await map.enter("china");      // fly to a destination, with its route + aeroplane
await map.home();              // back to the world
await map.prefetch("thailand");// upload a texture without moving
map.setLang("en");             // relabel
map.setLayers({ landmarks:false });
map.setFilm({ grain: 0 });     // any film layer, individually
map.setAtlas(false);           // bare relief, no painted sea or tint
map.on(e => …);                // "entering" | "arrived" | "marker"
map.destroy();                 // releases textures, listeners, canvases, context

map.active  map.camera  map.running  map.textures  map.framesDrawn
```

Plus a measurement surface used only by the bench: `step(dt)`, `realtime()`,
`bench(n)`, `gpuBench(n)`.

---

## 9. Phase 10 — mounted in the real site, behind a flag

`?map2=1` loads `map2/site-adapter.js`, which hides the old map and its film and
annotation layers and mounts v2 in their place. **Without the flag, nothing of
v2 is fetched at all** — verified: `moduleRequests: 0`, no stage, no engine, old
map at opacity 1, 0 console errors.

`index.html` gained **nine lines**: a guarded loader that creates no element and
makes no request unless the flag is present. Everything else on the page is
untouched.

Driven entirely by the site's own controls, verified by stepping each flight:

| action | result |
|---|---|
| click the page body | **no flight** (see the defect below) |
| Netherlands card | netherlands, zoom 29.04, centre 5.3, 52.2 — 115 frames |
| logo | world, zoom 1.00, centre 10.0, 22.0 — 114 frames |
| Thailand card | thailand, zoom 8.95, centre 101.5, 13.2 — 114 frames |
| China card | china, zoom 5.87, centre 104.2, 38.0 — 115 frames |
| logo | world, zoom 1.00 — 115 frames |

Header, brand, nav, destination panel, tour cards, chat widget, typography and
the hero copy all keep working; the screenshots show them over the new map.

Two more defects the integration testing caught:

4. **`[data-country]` matches 245 elements**, including `<body>` and all 241 SVG
   country paths. The adapter's first version used that bare attribute selector,
   so clicking *anywhere on the page* flew to Thailand. Narrowed to
   `.dest-item[data-country]`, which is exactly the three destinations.
5. **Every city name, landmark and route drew twice.** The old engine's
   annotation lives in `#world-map-labels`, `#flight-path-svg`,
   `#thailand-route-svg` and `svg.gfx-landmarks` — all siblings of
   `#world-map-bg`, not children of it, so hiding the map alone left them on
   screen. Visible in the Thailand view as doubled CHIANG MAI, HUA HIN,
   KOH SAMUI and HAT YAI.

Known gaps in the flagged mount, deliberately left:

- **Both engines exist with the flag on.** The old one is made invisible, not
  stopped, so it still pays its compositor bill. This is a preview switch; phase
  11 removes it outright.
- **The site's destination cards are still placed by the old engine's
  projection**, so on v2's map they no longer point at their cities. Rebinding
  them to `project()` is part of the real hand-over.
- **Scroll** is a small zoom lean (×1.28 across the page), not the site's own
  `camP` timeline.

## 10. Not built yet

- The site's real scroll camera. It drives from
  (`camP = countryEntered ? 1 + clamp01(y/contactY) : 2 * clamp01(y/contactY)`);
  v2 has no equivalent yet, and that is the main piece of phase 10.
- Province, river and lake vectors. v2 draws none — the photographic tile and the
  city labels carry the close-up.
- Country hover state on the world map.
- Mobile layout and touch gestures (pinch).

---

## 11. Rollback

| ref | what it is |
|---|---|
| `map-engine-base` (`48f2a45`) | everything working, before any of this |
| `bea8f5d` | v2 skeleton added, site unchanged |
| `redesign-base` (`afdf914`) | before the editorial redesign |
| `Fenerbahce` (`153954b`) | before the map redesign |

Everything in v2 is **additive**: `map2/`, `map2.html`, `illustrated-world.png`,
`tools/make-illustrated-world.mjs`. Deleting those four paths reverts it
completely. `index.html` has not been touched this round —
`git diff map-engine-base -- index.html` is empty.
