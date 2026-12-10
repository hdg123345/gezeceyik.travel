# Gezeceyik — continuous investigation log

Last updated 2026-12-10. Measurements are from a real CDP Chrome
(`--headless=new --enable-gpu --use-angle=metal`) against `node server.js`
on :3000, at 1440x900. "6x" / "4x" = `Emulation.setCPUThrottlingRate`, used
to stand in for a lower-performance laptop.

Nothing in this log is committed. All changes are working-tree only.

---

## 1. Resolved and verified

Each line states the measurement that proves it, not the intent.

**CTA contrast (WCAG 2.2 SC 1.4.3).** `--bg-white` #faf4e9 on `--accent`
#d96a4e measured **3.13:1**, and on `--accent-hover` #c05b42 **3.98:1** —
both under the 4.5:1 required at 15px/600. The button now runs on a new
`--accent-ink` token (= the palette's existing `--terracotta-ink`), giving
**5.40:1 → 6.76:1** across the gradient. Confirmed live:
`linear-gradient(135deg, rgb(168,69,42) 0%, color(srgb 0.566 0.233 0.142) 100%)`.
No hue was changed and `--accent` keeps every decorative use.

**Hover ripple.** The sweep was `rgba(255,255,255,0.22)`, which lifted the
button under its label to **3.50:1** — the control passed at rest and failed
on hover. Swept the alpha: 0.10 measures 4.42:1, 0.09 is the most this ink
takes while staying over 4.5:1. Now 0.09.

**Turkish nationality search.** `"İ".toLowerCase()` yields `i` + U+0307, so
the 8 nationalities beginning with İ (İran, İrlanda, İspanya, İsrail, İsveç,
İsviçre, İtalya, İzlanda) were unreachable by typing ASCII. `toLocaleLowerCase("tr")`
alone fixes those but breaks `Irak` (ASCII I → ı). The shipped fold replaces
the whole i-family first, then strips combining marks. Verified **10/10**
queries resolve, against **1/10** before.

**Country close-up deferral.** `prepareAll()` called `prepareCountry` with
`eager` falsy, but `preloadTile` ignored the flag and fetched all three
close-ups at load. Gated on the same flag. Desktop first load
**7.2 MB → 1.9 MB** production-equivalent (14.76 MB → 8.48 MB on the dev
server, which sends no gzip). Mobile was already correct. Verified no
visual change: SSIM 0.9952 at Thailand rest, against a 0.9993 control of two
runs of the same build — the delta is the intended contrast change.

Verified this did **not** cost transition performance. Hover-then-click
(what a mouse user actually does — you must be over a row to click it):

| CPU | deferred (now) | preloaded (before) |
|-----|----------------|--------------------|
| 1x  | 841 ms blocked, worst 175 ms | 806 ms, worst 174 ms |
| 4x  | 3012 ms, worst 645 ms        | 2988 ms, worst 656 ms |

Within run-to-run noise at both. An earlier single 6x run suggested +552 ms;
repeated at 1x and 4x it does not reproduce, so that figure was variance.

**Stale date floors.** `initCuratedTourBuilder` is an IIFE that runs once at
load and sets `min` from `now + 14d`; the custom pickers set `min` from
today. Both also used `toISOString()` (UTC, so wrong before 03:00 local in
Turkey). A tab left open for days therefore offered dates in the past. Now
recomputed on `visibilitychange`, `focus` and field focus, with stale values
cleared. Verified by shifting the clock 5 days with the page open:
`{"startMin":"2026-12-24"}` → `{"startMin":"2026-12-29"}`, planted stale
value cleared to `""`.

**Final regression pass.** Desktop 1440x900: 1 canvas, no horizontal
overflow, 0 page errors, all three countries land at `progress=1 flying=false`,
60 fps / worst frame 42.1 ms. Mobile 390x844: `gz-simple gz-phone`, no
overflow, 0 errors. File integrity: JSON-LD valid, 9/9 JS blocks parse.

---

## 2. Root cause found for the reported symptom

> "previous map showing under the cards in between animations"

**This is a thread-boundary desync, not a duplicated map.** There is one
map: one `<canvas>`, seven layer ids that make up its stack, zero WebGL
contexts. Confirmed again this session.

The tour panel is animated by a class toggle plus a CSS transition, and is
deliberately promoted to its own compositor layer (`index.html:1727-1736`):

```css
transition: opacity 0.8s cubic-bezier(0.4,0,0.2,1), transform 0.8s ...;
will-change: transform, opacity;
```

The map, by contrast, is driven entirely from the main thread — `--geo`,
`--mag` and friends are written per frame (`index.html:14557-14563`) and the
canvas and ~241 SVG paths repaint there.

So when the main thread blocks, **the map freezes and the cards keep
moving**. The last painted frame — the country you are leaving, or the world
you have not left yet — stays on screen underneath a panel that is fading on
schedule. That is exactly the reported appearance.

The blocking is real and large on slower hardware. Thailand → home at 6x:

```
14 long tasks, 3639 ms blocked in total, worst single block 962 ms
```

Per-stage, from the site's own `?debug=perf` instrumentation:

| stage      | exit (3 commits) | share |
|------------|------------------|-------|
| countries  | 1128 ms (pathGen 1012) | 42% |
| detail     | 416 ms           | 15% |
| water      | 78 ms            | 3%  |
| lines      | 32 ms            | 1%  |
| terrain    | 21 ms            | 1%  |

`countries` is d3 re-projecting the world geometry; the CPU profile agrees
(hot frames are minified d3-geo internals `Zs`, `Th`, `_`, `point`, plus
`setAttribute` writing path `d`).

**The compositor promotion is not a bug.** A previous session added it
deliberately, and the comment says why: the panel stuttered because the main
thread is saturated for the whole move, so promoting it keeps the panel
running. That fixed a real defect. Reverting it would trade a smooth panel
over a stale map for a stuttering panel over a stale map — the freeze itself
is untouched either way. I have not reverted it.

---

## 3. Still requiring investigation

- **The desync has no safe local fix.** It is a genuine trade-off between
  panel smoothness and map/panel consistency; both sides of the trade are
  symptoms of the same main-thread saturation. Removing the saturation is
  the only resolution that improves both, and that is architectural.
- **Could not reproduce visually on fast hardware.** Six paths were
  instrumented with ancestor-aware opacity (home→country, country at rest,
  country→home, country→country, scroll at home, scroll inside a country)
  and every captured frame was correct. The artefact needs the main thread
  blocked long enough to be seen, which is why it shows on the user's
  machine and not in an unthrottled harness.
- **Nationality search has a synonym gap**, not a casing bug: the UK is
  listed only as "Birleşik Krallık", so typing "ingiltere" returns nothing.

## 4. Known limitations — levers measured and rejected

Do not re-propose these without new evidence; each was measured.

- `REDRAW_MS` **does not help the exit.** 200 / 280 / 360 give 3721 / 3550 /
  4058 ms blocked, all with 3 blocks over 500 ms — noise. (It does help the
  inbound leg, which is why the default is already 200.)
- `countries-110m` instead of 50m: 9.3x faster but **visibly different** —
  39,706 differing pixels at world view and 61 states missing.
- Douglas–Peucker self-simplification: 2.7x at 0.19px deviation. Real but a
  geometry change to a map that must be preserved; previously declined.
- `projection.precision()` / adaptive resampling: **no effect** (48.2 → 45.3 ms,
  zero differing pixels). The source is already denser than the threshold.
- Culling the detail layer like the countries: **no effect** (29.4 → 29.1 ms).
- Gating the detail layer by zoom: **already implemented and already
  optimal** (`index.html:11088`). The 0.22 threshold is a deliberate margin
  under the earliest fade-in (0.3 geo, 1.8 mag) so the layer is never absent
  when it becomes visible. Tightening it risks the same class of bug.
- The terrain raster is **not** the cost: 2.4 ms at dpr 2. Texture-size and
  pixel-ratio hypotheses are dead.

## 5. Blocked on information only the owner has

Not defects — missing facts I will not invent.

- **TÜRSAB belge numarası and registered unvan.** *Seyahat Acentaları
  Yönetmeliği* m.17(3) requires the işletme belge numarası and unvan on the
  landing page and in every footer. Neither appears anywhere in the file;
  the footer carries only a copyright line.
- **A landline or 0850 number.** The only number on the site is a mobile
  (+90 533 838 61 02), identical to the WhatsApp link.
- **Whether taksit is actually offered.** The site says only "Taksit ve
  ödeme seçenekleri için bizimle iletişime geçin", which does not establish
  that it is.

---

# Legacy map investigation — 2026-12-10

## Phase 1–2: what was actually found

The live code path was already clean. Independently re-verified today:
**one** `<canvas>`, seven `#world-map-*` ids that are one map's layer stack,
**zero** WebGL contexts, zero React/Three.js/GSAP/ScrollTrigger/Lenis,
**zero** references to `map2` or `illustrated-world` in `index.html`.

Four things were real, and three of them have been dealt with.

| finding | status |
|---|---|
| `?map=satellite` — a second, photographic rendering path | **removed** (below) |
| `coming-soon.html` — orphan file, 0 references | **removed** |
| A stale comment claiming the current style fetches nothing photographic | **corrected** |
| `map2/` + `map2.html` still in git HEAD | **needs a commit — see below** |

## Phase 3: what was removed, and why it was safe

**The `?map=satellite` style.** The site carried two rendering paths. The
comment on the switch described the failure in the owner's own words: the
choice used to live in `localStorage`, so opening `?map=satellite` once
pinned *every later visit* to the photographic map "with no URL parameter in
sight and no UI to change it back". An earlier session defused that by moving
to `sessionStorage` — but a dormant second map is still a second map.

Verified before deleting: nothing outside the switch block ever read
`__gezMapStyle` (write-only), and no tool, doc, config or script depends on
`?map=satellite`.

Removed: the URL/sessionStorage switch (30 lines → 1 unconditional
`classList.add("map-illustrated")`), the `ILLUSTRATED` const, both
`if (ILLUSTRATED)` branches with their satellite halves (37→15 and 15→8
lines), and four dead `html:not(.map-illustrated) … { display: none }` rules.

The ~34 `html.map-illustrated …` selectors were **not** touched — those *are*
the current design, and the class is now always present, so they always match.
That is what made this a small change instead of a CSS refactor.

**One thing deliberately left:** `TILES[].url`. A first grep for `TILE.url`
returned zero and it looked dead, but `preloadTile` fetches with `t.url`
(`im.src = t.url`). It is live. Checking that is the only reason it survived.

## Phase 4: verification, on the running page

Before/after screenshots at four matched views, decoded and diffed per pixel:

| view | after vs before | after vs after (control) |
|---|---|---|
| home | 55.77% px differ, max delta 99 | 55.88%, max 104 |
| thailand | 43.47%, max 46 | 44.08%, max 61 |
| netherlands | 51.23%, **max 5** | 63.13%, max 89 |
| china | 56.19%, max 57 | 55.06%, max 44 |

The control — the same build captured twice — differs as much as, and on the
Netherlands considerably more than, before-vs-after. Mean delta ~0.4/255
throughout. That is the animated CRT grain, not the edit. **No visual change.**

Runtime, identical before and after: `map-illustrated crt-ok crt-tube
gz-cinematic terrain-ready`, 1 canvas, 0 WebGL, 7 map layers, no horizontal
overflow. All three legs fly and return: thailand z=8, netherlands z=26.62,
china z=5.3, each `flying:false progress:1`, each returning to `z=1 country:null`.
Mobile 390×844: `gz-simple gz-phone map-illustrated`, 6 cards, no overflow.
**0 console errors and 0 warnings on desktop and mobile.** 10/10 script
blocks parse.

Also re-verified that the China composite bug is genuinely fixed: with the
current `tileBlend`, Thailand (`full=5.76, into=3.00, z=8`), China
(`full=3.82, into=2.10, z=5.3`) and the Netherlands all reach blend **1.00**
at rest. No country sits on a permanent two-map composite any more.

## Phase 5: what is still there, and why

- `?view=cards|map` — **not** a legacy map. It forces the responsive tier so
  the phone layout can be checked from a laptop. The card layout *is* the
  current design's phone tier, and the choice is not persisted, so it carries
  none of the `?map=satellite` trap. Kept.
- `nav-debug.js` — loaded only under `?debug=nav`, and excluded from deploy
  by `.vercelignore`. Development only, unrelated to map versions. Kept.
- Every other root asset is referenced by `index.html`. No orphans remain.

## The one thing I cannot finish alone

**`map2/` (9 modules), `map2.html`, `illustrated-world.png`,
`tools/make-illustrated-world.mjs`, `MAP-ENGINE*.md` are deleted in the
working tree but those deletions are UNCOMMITTED.** Git HEAD still contains
the entire second WebGL2 engine *and* the loader that mounts it:

```
HEAD index.html:24190   if (new URLSearchParams(location.search).has("map2")) {
HEAD index.html:24192     s2.type = "module"; s2.src = "/map2/site-adapter.js";
```

`.vercelignore` does not exclude `map2/`. So anything that restores or
deploys from git — a `git checkout`, a `git stash`, a fresh clone, a Vercel
build from HEAD — brings the second map implementation back, which is a
concrete mechanism for "remnants of the old versions sometimes reappear".

Committing is the only thing that makes the removal durable, and I do not
commit without being asked.

## Follow-up, 2026-12-10: the stale frame on returning to a tab

Prompted by a screenshot of the running site at `localhost:3010`: Thailand's
place labels drawn (CHIANG MAI, KRABI, HAT YAI) over a camera far wider than
Thailand's landing zoom of 8, everything blurred by `applyTravelBlur()`, no
cards and no hero text. A half-finished shot, frozen.

**The port was a red herring.** `:3010` and `:3000` run from the same
directory and serve byte-identical HTML (same SHA-256 as the file on disk,
0 `map2`, 0 `?map=satellite`). An earlier note of mine calling `:3010` a
stale orphan is wrong and has been corrected.

**The real gap.** `park()`/`wake()` on `visibilitychange` only ever governed
CSS animations. The map is a canvas, and a canvas keeps whatever it last
painted. At rest nothing schedules another commit -- the map redraws on
camera motion or on resize, and neither happens when you merely come back to
a tab. So a tab backgrounded mid-flight comes back showing the frame it
froze on, and nothing replaces it.

Measured, with a real tab switch (open another target, wait, close it):

| build | visibilitychange | map commits on return |
|---|---|---|
| before | `["hidden","visible"]` | **0** |
| after | `["hidden","visible"]` | **1** |

The fix is one commit, only on the way back to a visible tab: `setView` with
the view the map already has re-runs `applyView` and repaints.

**A correction to my own earlier testing.** Several freeze/resume runs used
`Page.setWebLifecycleState`. That fires `hidden` on freeze but does **not**
fire `visible` on resume -- the page stays `hidden`. Results from those runs
(a 1.8 s `z` lag, cards never appearing) were measuring a page that still
believed it was hidden, and should not be read as site behaviour. A genuine
tab switch is the only reliable way to exercise this path.

**Still not reproduced:** the exact screenshot, on demand. The repaint gap is
real and now closed, but I could not make a flight strand itself mid-shot in
a visible tab. If it recurs, the useful detail is whether the tab had been in
the background, and whether the map corrects itself within a second or stays
wrong until you interact with it.
