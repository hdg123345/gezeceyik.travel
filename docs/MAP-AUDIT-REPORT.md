# Forensic map audit

2026-12-04. Investigated at runtime in a real browser, not from source names.

---

## The short version

**There is only one map renderer.** No duplicate implementation exists, so
nothing could be removed — and I removed nothing. What you were seeing is real,
but it is not two map systems. It is **one renderer compositing two levels of
the same imagery, with the blend between them never completing in China.**

China's *resting* country view sat at **blend 0.61** — a permanent 61/39
composite of the sharp close-up and the world texture magnified past its own
resolution. Two map artworks on screen at once, for as long as you stayed
there. Thailand and the Netherlands both complete the blend, which is why this
survived every previous attempt: anyone checking those two saw a clean map.

---

## 1. All map renderers discovered

**One.** A single 2D-canvas renderer, built on d3-geo + topojson, drawing into
`#world-map-terrain`. Its layers, all part of that one renderer:

| layer | element | what it is |
|---|---|---|
| sea / base | `#world-map-bg` | CSS gradient, `position: fixed` |
| land raster | `canvas#world-map-terrain` | the photographic terrain, clipped to land |
| country vectors | `svg#world-map` | ~241 country paths |
| wash | `svg#world-map-wash` | tint pass |
| labels | `svg#world-map-labels` | place names |
| detail | `g.geo-detail` | provinces, rivers, admin lines |

## 2. All active canvas and WebGL instances

Measured at runtime by wrapping `HTMLCanvasElement.prototype.getContext` before
any page script ran, then sampled at load, inside each of the three countries,
and after returning to the world:

```
canvases ........... 1   (#world-map-terrain, context "2d")
WebGL contexts ..... 0
Three.js ........... absent  (typeof window.THREE === "undefined")
React Three Fiber .. absent
renderers .......... 1
```

Constant across every country and every return to the world map. There is no
WebGL anywhere on this site — the only `getContext` calls are `"2d"`.

**So several things the brief asks about do not exist here and cannot be
cleaned up:** Three.js scenes, WebGL renderers, R3F `<Canvas>` instances,
shader materials, render targets, framebuffers, texture/geometry/material
disposal, GSAP timelines, ScrollTrigger instances, React mounting and
unmounting. This project has no React, no Three.js, no GSAP, no ScrollTrigger
and no Lenis.

## 3. All obsolete map components identified

**None in the active application.** Inactive things that exist on disk:

| item | status |
|---|---|
| `map2/` + `map2.html` | A complete second engine (WebGL2 + baked atlas). **Inert** — gated behind `?map2=1`; without it no module is imported and no fetch is made. Kept deliberately; see `MAP-ENGINE-V2.md` |
| `illustrated-world.png` (371 kB) | **Zero references.** Output of `tools/make-illustrated-world.mjs`, never loaded |
| `coming-soon.html` | Unreferenced from the site |
| `?map=satellite` style | A real alternate style, reachable only by URL and remembered per **tab session**. Not active by default |

## 4. The exact reason the previous map appeared behind the current map

Not a leftover component. The `illustrated` style is documented as *"flat
stylized land on a painted sea, vector all the way down"*, and an older comment
still in the file claims *"nothing photographic is fetched at all"*. Both are
now out of date: the photographic pipeline was switched back on inside the
illustrated style in two steps, and the file records each one:

> *"The illustrated style draws the LAND as vector and the physical raster
> underneath it … it is 941kB."*

> *"Was disabled in the illustrated style because that style had no raster at
> all. **Now that the world IS a raster**, the close-up is what keeps the
> country view the SAME map rather than a flatter one."*

So two raster levels are composited: the 4096px world texture, and a
per-country close-up JPG. `tileBlend(z)` crossfades between them:

```js
const TILE_IN = 3.0, TILE_FULL = 7.0;      // fixed window
```

**But the countries land at very different depths.** Measured from the running
page:

| country | lands at z | `tileBlend` on arrival | result |
|---|---|---|---|
| Netherlands | 26.63 | 1.00 | clean close-up |
| Thailand | 8.00 | 1.00 | clean close-up |
| **China** | **5.30** | **0.61** | **permanent 61/39 composite** |

China is pinned at `zoom: 5.3` in its country config — below `TILE_FULL = 7`,
so the crossfade can never finish. The world texture stays mixed into the
China view at 39%, blurring the relief and desaturating it, permanently.

That is the duplicate map. One renderer, two imagery levels, a blend that
stops three quarters of the way across.

## 5. Every obsolete file, asset or rendering path removed

**Nothing was removed.** No obsolete renderer exists; deleting any of the
layers above would have deleted the current map. The brief's rule 10 — do not
leave multiple map implementations active — is already satisfied, and was
before I started.

The change is to one function:

```js
function tileBlend(z) {
  const C = TILE && COUNTRIES[TILE.key];
  const land = (C && (C.zoomFit || C.zoom)) || TILE_FULL;
  const full = Math.min(TILE_FULL, land * 0.72);
  const into = Math.min(TILE_IN, full * 0.55);
  const u = (z - into) / (full - into);
  const t = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return t * t * (3 - 2 * t);
}
```

The window now scales to the country's own landing zoom, so the swap still
happens inside the fast part of the shot where travel blur hides it, and it is
guaranteed complete on arrival — including for a country added later that
lands shallower than China.

| country | window before | window after | on arrival |
|---|---|---|---|
| Netherlands | 3.00 → 7.00 | 3.00 → 7.00 *(unchanged)* | 1.00 |
| Thailand | 3.00 → 7.00 | 3.00 → 5.76 | 1.00 |
| China | 3.00 → 7.00 | 2.10 → 3.82 | 1.00 |

## 6. Every retained shared component or asset

Retained because each is load-bearing: `world-terrain-map.jpg` (the land's
relief in every view), the three close-up JPGs, `#world-map-terrain`, the four
SVG layers, `maps/*-detail.json`, `maps/water-*.json`, `admin1-lines.json`,
`rivers-lines.json`, the `.ne-cache/` sources. Retained deliberately though
inactive: `map2/`, the `satellite` style. Unreferenced and safe to delete when
you want: `illustrated-world.png`.

## 7. The final active map architecture

One renderer, one timeline, one country controller:

```
camP  0 world ─── 1 country ─── 2 contact        (one scalar, three stops)
  │
  └─ one 2D canvas  #world-map-terrain
       ├─ world texture      world-terrain-map.jpg   (4096x2048)
       └─ country close-up   maps/<country>.jpg      blended by tileBlend(z)
     four SVG layers: countries, wash, labels, geo-detail
```

Country transitions change the view of that one map. Nothing else renders a map.

## 8. Browser screenshots before and after

In `debug-evidence/`: `MAP-china-before-after.png` (China's settled view, the
blend at 0.61 vs 1.00) and `MAP-nl-raster-swap.png` (the world texture
magnified 12x beside the close-up, showing what was being mixed in).

## 9. Results of all country-transition tests

Transition suite, **23/23 pass**: each country in and out, country to country,
a flight reversed mid-air, slow / fast / repeated scrolling both directions,
modal open and close. Layer counts identical throughout: 1 canvas, 86 SVGs,
3541 paths, 114 animations.

Renderer inventory re-sampled inside Netherlands, Thailand and China, and after
returning to the world: `canvases=1 gl=0` every time.

Objective check on the fix, SSIM of the settled view before vs after:

```
China     0.9660     <- changed materially, as intended
Thailand  0.9978     <- control: unchanged, at JPEG-noise level
```

## 10. Actual performance measurements

Five full cycles (Phase 7's minimum):

```
baseline  {dom 6511, paths 3541, canvases 1, svgs 86, animations 114}
after 5   {dom 6511, paths 3541, canvases 1, svgs 86, animations 114}
resources flat -- no accumulation
```

| leg | p50 | p95 | max | >33ms |
|---|---|---|---|---|
| enter thailand | 16.7 | 18.1 | 178.3 | 8 |
| exit thailand | 16.7 | 23.1 | 139.6 | 6 |
| enter netherlands | 16.7 | 20.5 | 155.7 | 10 |
| exit netherlands | 16.7 | 24.7 | 128.4 | 10 |
| scroll down | 16.7 | 17.4 | 42.5 | 1 |
| scroll up | 16.7 | 17.7 | 18.4 | 0 |

**The fix is performance-neutral by construction** — same two images, same
`drawImage` calls, only the blend factor differs. No canvas, context, renderer
or listener is created or destroyed by it. Absolute figures above are inflated
by background load (loadavg 5.3–5.7 from the browsers already open on this
machine); what matters here is that resources are flat across five cycles.

The dominant cost remains `pathGen` in the country commit (18.7 ms Netherlands,
61.1 ms Thailand this run), which is d3 re-projecting the geometry — the
documented ceiling, untouched by this work.

## 11. Remaining limitations

1. **The world texture is still magnified between z 1 and the blend window.**
   Early in every flight the land is the 4096px texture scaled up, which is
   soft. That is a genuine level-of-detail ramp, not a second map, and the
   file says the window sits where travel blur hides it.
2. **`?map=satellite` persists for the tab session.** Open it once to compare
   and that tab keeps the photographic style until it is closed. A new visit is
   always the real site. If you have a tab stuck on it, that alone could look
   like "the old map" — worth ruling out before anything else.
3. **Tiles are evicted after two countries** (`TILE_KEEP = 2`). Visiting all
   three means the third refetches. On the dev server that is a real download,
   because it sends `no-store`; in production Vercel sends
   `max-age=31536000, immutable`, so it comes from disk cache. **I left this
   alone** — the symptom is local-only and raising the cap would trade memory
   for nothing in production.
4. **Safari untested.** No WebKit or iOS simulator on this machine.
5. `illustrated-world.png` (371 kB) is unreferenced; say the word and it goes.
