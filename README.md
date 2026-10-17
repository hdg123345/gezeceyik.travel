# Gezeceyik — gezeceyiktravel.com

Marketing site for Gezeceyik / Kıbrıslı Gezgin (Thailand tours). One static
page plus one serverless function. No framework, no bundler, no build step.

## Run it

```bash
npm install            # nodemailer (API) + dotenv (local only); needs Node >= 20
cp .env.example .env   # optional: email delivery for the forms, see below
npm run dev            # http://localhost:3000
```

`server.js` is a tiny dev server: it serves the files in this folder and
mounts `api/booking.js` at `POST /api/booking`, exactly as Vercel does. Open
the site through it, not via a file:// URL or a plain static server, or the
forms cannot send.

There is no build. What is in the repo is what gets deployed.

## Environment variables

All optional locally; on Vercel set them under Settings → Environment
Variables (see `EMAIL_SETUP.md` for the step-by-step, in Turkish).

| Variable | Purpose |
|---|---|
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Send form submissions through Gmail (an App Password, not the account password) |
| `WEB3FORMS_ACCESS_KEY` | Alternative provider; used first if set |
| `INQUIRY_TO` | Where submissions are delivered (default `gezeceyik1travel@gmail.com`) |
| `PORT` | Dev server port (default 3000) |

Nothing secret lives in the client. The page only knows the public inbox
address it shows as a fallback when the API is unreachable.

## Layout of the repo

| Path | What it is |
|---|---|
| `index.html` | The whole site: styles, markup and scripts in one file (see below) |
| `coming-soon.html` | The launch gate page, self-contained (only Google Fonts) |
| `api/booking.js` | Serverless function: validates a form submission and emails it |
| `server.js` | Local dev server (not deployed, see `.vercelignore`) |
| `nav-debug.js` | `?debug=nav` diagnostics panel (not deployed) |
| `vercel.json` | Coming Soon redirects, cache headers, the `/api` rewrite |
| `world-terrain-map.jpg` | 4096×2048 world texture drawn on the map canvas |
| `maps/<id>.jpg`, `maps/<id>-detail.json` | Per-country close-up texture and geographic detail |
| `*.avif`, `*.jpg`, `og-image.jpg`, `favicon.svg` | Tour photography, social image, icon |
| `robots.txt`, `sitemap.xml` | SEO |

External runtime dependencies are exactly two scripts from d3js.org
(`d3.v7`, `topojson.v3`) plus Google Fonts.

## How `index.html` is organised

Top to bottom, the `<script>` blocks are:

1. **Language bootstrap** — reads the saved `tr`/`en` choice before paint.
2. **World map** (`initWorldMapBackground`) — d3 `geoMercator`
   (`scale(w/6.5).center([0,20])`), the world-atlas 110m countries as SVG,
   the terrain JPEG drawn on a `<canvas>` in horizontal strips (Mercator is
   separable), a 2-level mip chain (4096 / 2048, both canvases so their
   pixels stay resident), and the Thailand tile that crossfades in past
   zoom 3. `window.__gezMap` is the small API the other blocks use
   (`setView`, `project`, readiness).
3. **City labels** (`initCityMarkers`) — `CITY_LABELS` is the single
   dataset: `{ key, lonlat, name: { tr, en }, dx?, dy? }`. One `<text>` per
   city, centred on its projected point through the map's own projection;
   the names ride on `data-tr` / `data-en` and are swapped by the site's
   `applyTranslations()` like every other string.
4. **Landmark icons** — the 36 illustrated markers, positioned through the
   same projection.
5. **The cinematic** (`thailandHeroZoom`) — the WORLD ↔ THAILAND camera.
   One master timeline, `camP` (0 = world, 1 = Thailand, 2 = contact leg).
   A wheel/touch gesture requests a *shot* between two stops; every frame
   evaluates the camera, the wash, the dioramas, the route, the cards and
   the left panel as pure functions of the current progress, which is what
   makes reversing mid-flight free and keeps the two directions identical.
   The terrain is re-committed at most every 120ms while moving
   (`commitView`), and the camera layer moves with a compositor `transform`
   and `filter: blur()` in between — never a paint-time SVG filter, which is
   what produced the black/white/pixelated frames historically. Reversal
   duration comes from the leg's own timing, never from the shot being
   reversed.
6. **Tour views, pricing, booking and day modals, nationality lookup,
   i18n** — the content half of the page. `applyTranslations()` at the end
   is the only localisation mechanism.
7. **Cursor plane** — the decorative pointer on desktop, and its wake: a
   fixed `<canvas>` under the plane, drawn from the plane's own rAF loop
   (no second loop). A fixed pool of parcels (typed arrays, one cached
   sprite, nothing allocated while it runs) is laid by a point that trails
   the cursor by ~65ms, one parcel per few px travelled, then drifts on a
   curl-noise field whose grip grows with age. Two grain sizes of the same
   medium: fine bright short-lived parcels for the core, coarse faint
   long-lived ones for the tail. The loop sleeps once the last parcel has
   dissipated. Position is written straight from the last `mousemove`; the
   nose turns with a 55ms time constant clocked by elapsed time, so the
   feel does not change with the frame rate (it used to be a per-frame
   fraction and doubled in duration when the CRT passes halved the rate).
7b. **Scroll reveals** (`premiumPolish`) — one IntersectionObserver and one
   CSS rule (`.rv` → `.rv.is-visible`, 18px rise, 0.7s settling ease-out,
   `--rv-i` × 70ms cascade capped at 5). Groups: the card-first page's
   intro / tour cards / stops, and on the tour page the itinerary days, the
   photo grid and the sidebar (re-applied on every `gezeceyik-view` open,
   since those lists re-render). Reveals never un-reveal. Off under
   reduced motion.
8. **Tour-card tilt** (`tourCardTilt`) — on hover-capable pointers only,
   the four tour cards turn up to 4° toward the cursor: one delegated
   `pointermove` handler writes `--rx`/`--ry`, the transform lives in the
   `.is-tilt:hover` CSS rule. No loop; nothing on phones/iPads, reduced
   motion or the sold-out card. (The only outcome of the ThreeUI review —
   ThreeUI itself is a React/Three.js catalog with nothing drop-in for this
   page.)

### Two pages, decided before the first paint

**Temporary state (2026-09-20):** the four tour cards carry no dates. Each
date badge reads "ÇOK YAKINDA" and keeps its real text in `data-date-tr` /
`data-date-en`; each date meta line is commented out in place; the city
cards' night counts are off in `DESTS` (old strings in comments beside
them). Nothing else about the cards changed. Every `TEMPORARY` comment in
`index.html` marks one of these; to restore, put the badge texts back from
the data attributes and uncomment the lines.

## Map style

Two looks, one map. `html.map-illustrated` — the default, and the site's own
style until 21 July 2026 — draws the countries as flat stylized land on a
painted sea. Each country takes one of **twelve muted atlas tones** (sage,
olive, dusty green, sand, ochre, clay, terracotta, peach, mustard, beige,
blue-green, teal) from `data-tint`, which the map script deals by a greedy
colouring over topojson's own adjacency graph, so **no country touches one of
its own colour**. The search starts at a rotating offset rather than zero:
greedy-from-zero is a valid colouring but a planar map needs only five, which
put 79 of 177 countries on the same tint. The sea is a deeper blue-teal than
the original so the coast reads against the lighter, more varied land. It is
vector, so a coastline is exactly as crisp at zoom 27 as at zoom 1, and
nothing photographic is fetched at all — no world texture, no close-up JPG, no
tone pass. The city labels invert with it (ink on a paper halo).

Without the class the same paths go transparent and the satellite terrain
shows through instead, with the per-country close-ups below. `?map=satellite`
/ `?map=illustrated` switches and is remembered in `localStorage`.

**What moves during a flight.** With the satellite terrain a motion commit
re-projects only the destination country's path and leaves the other 176 to
the camera's CSS transform: the terrain carries the land, the country paths
are transparent, and the one visible path (the destination's ink coast at
close range) has to track the redrawn terrain.

In the illustrated style the paths *are* the land, and leaving them to the
transform means the browser rasterises the layer once and scales that bitmap
— measured at 177 path writes against 89 transform writes across one flight,
i.e. 88 of 89 frames showing an up-to-8× upscaled raster. That is the
pixelation during the zoom, the snap back to sharp at the end, and the tile
repaints that read as flashes. So a motion commit calls
`refreshVisibleCountryPaths()`: each country's geographic box (computed once
with `d3.geoBounds`) is projected and tested against the viewport, and the
ones on screen have their path rebuilt. Vector all the way down, at every
commit — 2301 path writes across a flight now, and the frame cost went *down*
(p95 20.5 → 17.4 ms), because re-projecting a handful of visible paths is
cheaper than making the compositor re-raster a giant scaled layer. Off-screen
countries stay stale and are re-projected the commit they come into view; the
settle commit puts every path back on the projection.

Everything else is shared and unchanged either way: the projection, the
camera, the 36 landmark icons, the 25 city labels, the route, the dioramas,
the cards, the CRT treatment, the navigation.

`world-map-detailed.jpg` (a 1049 × 699 atlas illustration, added 2026-05-20)
was never referenced by any code and is not this style; it is not restored.

## Destination countries

The cinematic is one camera, one timeline, one state machine; the **country
is a parameter of it**. `COUNTRIES` (beside `DESTS` in `index.html`) holds an
entry per destination — `iso` (the world map's own country id), optional
`zoom`, `dests`, `route`, `diorama`. The chain is

    camP 0 ── world ── 1 ── Thailand ── 2 ── Netherlands ── 3 ── contact

with `SHOTS` naming the four stops, and `camView = camViewOf(camP)` — rising
to 1 on arrival, dipping to 0 at the midpoint of a country-to-country leg,
falling back to 0 as the page travels to contact. Everything on the stage is
still a pure function of it, so scrolling up retraces the identical
animation with no separate reverse path.

- **Country to country** — on the 1 → 2 leg the camera pulls back along the
  first country's own path to zoom 1, and flies in along the second's.
  `viewFor(0)` is `{z: 1, tx: 0, ty: 0}` whatever the country, so the halves
  join at the **opening world view itself** (measured: the midpoint frame is
  exactly z 1, tx 0, ty 0), and `setFlightCountry()` swaps `CO` there, at
  world scale, where nothing on screen can jump. One scroll runs the whole
  thing; reversing mid-leg turns the same progress round.
  The leg carries its own easing, `easeLegPair` — `easeInOutPower4` applied
  to each half. Eased as one move it would cross the world view at its
  fastest (the reader saw Europe swing past at zoom 5 and never the world);
  eased per half the camera settles into the world view and sets off again,
  ~700 ms below zoom 1.6. 3000 ms for two moves, so each half is quicker
  than a single 2300 ms leg.
- **Everything a country costs is paid before its leg**, never inside it.
  `prepareCountry()` builds that country's stage (its own `<g data-stage>` in
  the route SVG and its own layer div), measures it and decodes and tones its
  close-up tile; it runs at load, on resize, and again when a leg towards
  that country is requested. `setFlightCountry()` is then a pointer swap and
  a `display` toggle. Rebuilding the stage at the swap cost a 37 ms frame
  mid-flight, and measuring there read a country path that a motion commit
  had left stale — `measure()` now calls `syncPaths()` first, since only the
  destination country's path is rewritten during a flight.
- **Framing** — `measure()` reads the selected country's real path, so the
  camera is derived from the projection, never from screen coordinates.
  Thailand's `zoom: 8.0` sets the reference band (the share of the viewport
  its height fills); a country without an explicit `zoom` flies to whatever
  depth fills the same band. Copying 8.0 would frame each country by
  accident — at 8.0 the Netherlands, a fifth of Thailand's height, is a blob
  mid-screen.
- **Stage** — `ensureRouteDom()` rebuilds when the country changes: cards
  from `CO.dests`, dioramas only where the country has art, the route only
  when `route: true` (without one every stop counts as reached, so the cards
  and leaders keep their own schedule). The pinned panel shows that
  country's tour cards, or its `.tour-card--placeholder` when there are none
  yet.
- **Close-up images** — each country's `closeup` (`closeupImage`, `bounds`,
  `px`, `tone`) is the high-resolution JPG in `maps/` it is drawn from at
  close range; the map builds its registry from those, so the country table
  is the only place an asset is named. `bounds` and `px` are not optional
  extras: a JPG carries no geography, so the window it covers and its source
  resolution are what let the projection place it and the quality rule check
  it. Adding a country is a JPG in `maps/` plus one entry. Nothing about the rendering is per-country:
  the same strip renderer draws the world texture and every close-up, and
  `tone` is the per-channel map that puts a crop into the world texture's
  grade (it is brighter and bluer than raw NASA; a fit made over Thailand
  leaves the Netherlands reading as a bright rectangle).

### Inland water

The map draws country polygons, so for most of its life "water" was simply
wherever no country was drawn. Every lake on earth was land, and the only
inland water anywhere was the handful inside a destination country's own
detail file — which meant the same square kilometre was land at the world
view and water at the close-up. That is a *classification* changing with
zoom, not a level of detail, and it is the bug that the IJsselmeer exposed.

`maps/water-110m.json` (9 kB, 24 lakes) and `maps/water-50m.json` (343 kB,
91 kB gzipped, 412 lakes) are Natural Earth's lakes at the same two tiers the
world is drawn at, built by `tools/make-water.mjs`. The world file loads with
the topology; the 50m file loads with the regional country tier and replaces
it. A destination's own 1:10m lakes come from its detail file. Each tier
replaces the one before it — they are never stacked.

`kind` carries Natural Earth's `featureclass`, so what counts as a lake, a
reservoir or an alkaline lake is the dataset's judgement. Nothing is inferred
from a polygon's shape, size or colour.

The layer sits directly above the country fills and below the detail layer,
whose province fill is opaque: inside a destination those provinces cover the
global water, and that country's own 1:10m lakes draw over them, arriving at
the same `--geo` 0.30 as the provinces so the water is never briefly painted
out. `orderLayers()` keeps both overlays after the countries — a local
`maps/*.json` beats a CDN every time, so without it a water file that arrived
before the world topology was appended to an empty map and ended up
underneath the entire world.

The Caspian Sea is not in Natural Earth's lakes at any tier — it lives in
their ocean layer — so it renders as sea. No country polygon covers it, which
is the correct result by the dataset's own classification.

**`?debug=geo`** (development only, never remembered) paints every geometry
by what the data says it is: land neutral with red country borders, water
strong blue, provinces amber outlines, rivers cyan, and the CRT removed. A
misclassified feature reads as wrong rather than merely stylised.

`tools/audit-geometry.mjs` audits every tier the map draws — world-atlas at
110m and 50m, Natural Earth admin-0 at 10m, and all three lake tiers — for
rings wound the way d3-geo reads as *the rest of the globe*, unclosed rings,
rings too short to enclose anything, coordinates off the sphere, and
MultiPolygon parts lost between tiers. Current state: the 10m and lake tiers
are clean; the world-atlas tiers report three rings whose planar signed area
looks inverted, all explained — Fiji and Russia cross the antimeridian (a
planar area test is meaningless there, and d3-geo clips them spherically) and
North Korea carries a 4-point zero-area ring that draws nothing. Polygon
counts rise monotonically with tier for every country checked (Canada
30→141→412, Indonesia 13→133→264, Japan 3→34→109), so no country loses its
islands as the camera closes in, and South Africa's Lesotho hole survives
every tier.

### The world tier

The whole map is **Natural Earth 1:50m** (`world-atlas@2/countries-50m.json`):
241 countries, 1 616 polygons, **99 539 points**, 756 kB / 230 kB gzipped.

It was 1:110m — 285 polygons and **10 587 points for the entire planet**, the
Netherlands being sixteen of them. That is why the map read as hand-drawn
blobs: at that tier most islands simply do not exist. The Caribbean, the Greek
and Mediterranean islands, Japan's islands, Indonesia and the Philippines, the
Canadian arctic and New Zealand all appear at 1:50m and did not before.

There is one source for every country on screen. A destination and its
neighbours are raised to 1:10m from that country's own detail file; nothing
else swaps. The separate "regional 1:50m" tier that used to be fetched and
walked per destination is **gone** — once the world is 1:50m it was a second
fetch of the same file and a pass over 241 features to replace each with
itself.

**Cost, honestly.** Median frame unchanged at 16.7 ms. The two legs where the
whole world is on screen pay for it: `click → country` p95 38.8 → 45.8 ms and
`country → world` p95 18.3 → 50.9 ms, with the settle frame at ~145 ms. A
cache of the world view's projected paths was tried and removed — it
mis-rendered the map (clicks inside Thailand resolving to Russia) because a
cached string outlives the selection and the projection it was built for, and
the saving was never measured. A correct version would have to key on the
selection identity as well as the viewport.

### Why one region looked cruder than another

Europe read as coarser than Southeast Asia, and the reason was **not** a
second dataset or a fallback. Every country comes from the same Natural Earth
family through the same `d3.geoMercator`. Measured as drawn vertices per
100 px of outline on screen:

| | tier | before | after |
|---|---|---|---|
| Thailand's neighbours (zoom 8) | 1:50m | 30–35 | 30–35 |
| Netherlands' neighbours (zoom 26.6) | 1:50m → 1:10m | **7–14** | **25–50** |

Same data, same projection, same code path: the Netherlands is framed at 27×
and Thailand at 8×, so the identical 1:50m geometry is stretched over three
times the screen in Europe. The regional tier was fixed at 1:50m regardless.

It now follows the magnification, the way the close-up imagery already did
(the quality rule). `tools/make-country-detail.mjs --zoom <n>` writes a
`neighbours` tier at 1:10m when a country's flight zoom is at or above
`--zoom-10m` (default 12), clipped to that country's own view window with
Sutherland–Hodgman and quantised to a third of a pixel at that zoom. The
Netherlands gets 13 countries and 10 668 vertices for it (file 324 → 501 kB,
98 → 150 kB gzipped); Thailand gets none, because at 8× the 1:50m tier
already measures the same. **The rule is the zoom, not the country.**

Precedence: `__lodOwn` (a country's own full 1:10m outline) outranks `__lod`
(a neighbour's clipped 1:10m) outranks the 1:50m world.

### The neighbour tier is window-clipped, so it is scoped to its destination

This is worth stating on its own, because getting it wrong put a hole through
the middle of Europe.

`netherlands-detail.json` declares `bounds: [1, 11, 48, 56]` and clips its
neighbours to it. Inside that window the data is complete and right; outside
it the countries are stumps:

| | real extent (NE 1:50m) | as shipped in the neighbour tier |
|---|---|---|
| France | lat 41.3–51.1, 10 rings | lat **48.52**–51.1, 1 ring |
| Germany | lat 47.3–55.1 | lat **48.52**–55.1 |
| Czechia | lon 12.1–18.8 | lon 12.1–**13.87** |
| Austria | lon 9.5–17.2, 272 pts | lon 13.44–13.87, **40 pts** |

That tier used to be written straight into the shared feature objects the
moment the file arrived — and `prepareAll()` asks for every detail file at
load. So at the WORLD view France, Germany, Austria and Czechia all lost
everything south of 48.5°N: one contiguous gap across central Europe, with
Austria reduced to a 2×1 px crumb. The data was never missing; it was being
used outside the window it was built for.

`setNeighbourTier(key)` scopes it. The tier is installed when that country is
entered and reverted to the authoritative 1:50m world geometry when it is
left; `__world` holds the original. `null` means the world view. Verified by
`scratchpad/prof/eurocheck.js`, which compares every European country's drawn
extent against Natural Earth at the world view, inside the Netherlands, and
again on return.

A country's OWN outline (`__lodOwn`) is a different case and is not scoped: it
is complete rather than clipped, so it stays. It is also *filtered* to the
window, which drops the Netherlands' Caribbean municipalities. Carrying those
over was tried and reverted — `measure()` frames the camera from the country
path's bbox, so a ring at lon −68 aims the Netherlands flight at the
mid-Atlantic and collapses its zoom to the floor. Framing the main landmass
instead would fix that for every country with distant territory (France
reaches Réunion, Norway Svalbard), but that is the camera.

The swap happens before any flight, so no geometry changes mid-transition.

### Global line layers: admin-1 and rivers

Two layers, one pipeline (`tools/make-lines.mjs --source admin1|rivers`).
Natural Earth publishes both as **lines**, which is what this map wants: the
country fills and their borders are already drawn, so a province polygon
would only repaint the same colour — and a line cannot run outside its
country, cross a neighbour, leave a gap or change a shape. A shared boundary
is one feature drawn once, so Douglas–Peucker on it moves both sides together
and nothing comes apart.

| layer | file | gzipped | buckets | points | appears from |
|---|---|---|---|---|---|
| admin-1 boundaries | `maps/admin1-lines.json` | 271 kB | 1 231 | 39 460 | `--mag` 2.5 |
| rivers | `maps/rivers-lines.json` | 233 kB | 825 | 33 276 | `--mag` 1.8 |

Rivers carry Natural Earth's own **scalerank** per bucket, and that is what
decides when each appears: ranks ≤3 from the regional view, 4–5 from 4×, 6–7
from 9×. The dataset's judgement of a river's importance, not a guess from
how long it looks on screen. The band is applied in JS as well as CSS — a
bucket the camera is not close enough to show is skipped before projection
and taken out of the tree, because opacity alone still costs both.

Both are bucketed into a 3° grid, each bucket one `MultiLineString` with its
own box, so the same culling that skips off-screen countries skips these.
A culled bucket has its `d` **cleared**, not left alone. Skipping the write
and keeping the previous frame's path is what made a flight into a country
flash with other countries' detail: at the world view every bucket holds a
world-scale path, and as the camera closes in those paths stay inside the
viewport while the buckets' real positions leave the window — so the cull kept
them on screen until the settle commit wiped them in one jump. Measured on the
world → Netherlands flight: **1 004 admin-1 buckets drawing mid-flight against
14 at rest**; now 25 → 15 → 14 as the camera arrives. Off screen draws
nothing, not the last thing it drew.

`projectLayer` computes the visible lon/lat window **once** per commit by
inverting the viewport corners and culls by comparison — projecting four box
corners per feature instead costs four projections each, which at two
thousand buckets was measured as p95 19 ms → 42 ms.

Nothing names a country. `--mag` reaches one element per layer, the group:
`stroke-width` is inherited in SVG and group opacity applies to the group. A
per-frame custom property invalidates style for every element whose rules
read it, and scaling the *national* border weight the same way was tried and
taken out again — p95 20 ms → 28 ms across all 177 country paths, and it did
not make Europe read.

Inside a destination the detail layer's opaque province fill covers both,
which is what stops two sets of seams a kilometre apart.

#### Boundaries are kept off the water

A province boundary is administrative, and administrative boundaries really do
run through lakes — Flevoland's share of the IJsselmeer is drawn down the
middle of it in every cadastral map. No atlas draws that line, because the
water surface is not divided to the eye. Ours did: a seam straight across the
IJsselmeer, legible through lake fill that stops at 0.9.

The geometry is right, so the geometry is left alone and the water is punched
out of what gets painted. `buildDetail` writes a `<mask>` — white land, black
lakes, the same `d.lakes` features the lake layer draws, so the two can never
disagree about where the water is — and the seam layer carries it.

Fill and seam are two layers (`.geo-provinces`, `.geo-province-seams`) because
only one of them may be masked: masking the whole group punched the province
*fill* out over the lake too, and the 0.9 lake fill then let whatever sits
underneath read through it.

`scratchpad/prof/overwater.js` audits this geometrically rather than by pixels
— the CRT grain is animated, and a pixel diff of two identical frames inside
the lake disagrees on **57 %** of them, which is louder than anything being
measured. It samples along every rendered line and tests containment in the
lake polygons, and reports what the geometry does separately from what is
painted:

```
                 geometry crosses water   water-masked   PAINTED over water
provinceSeams              11.14 %            yes              0.00 %
globalAdmin1                0.03 %            no               0.03 %
countryBorder               0.00 %            no               0.00 %
globalRivers                0.00 %            no               0.00 %
```

No national border and no coastline is drawn across a lake; the only land
boundary whose geometry crosses water is the administrative one, and it is not
painted there.

**Cost, honestly:** the typical frame is unchanged at 16.7 ms (60 fps); p95
over a leg goes from ≈21 ms to ≈30 ms and the single settle frame from ≈65 ms
to ≈100 ms. That is ~72 000 points of real geometry re-projected per commit,
which in the illustrated style cannot ride the camera's CSS transform. The
levers are the builder's `--tol`, `--min` and `--rank`, not the renderer.

#### One projection, one path

`projection` is the single `d3.geoMercator()` and `path` the single
`d3.geoPath()` built from it. Countries, the destination's own outline, the
wash's spotlight hole, water, admin-1, rivers, provinces, lakes, city dots
and city labels, the route and the landmark icons all go through that one
pair — there is no second transform and no manual offset anywhere.

### First-order administrative boundaries

Every country shows its internal divisions as the camera closes in — German
Länder, French departments, Japanese prefectures, Brazilian states — not just
the destination. `maps/admin1-lines.json` (867 kB, 287 kB gzipped, 1 231
buckets, 9 382 boundaries, 39 460 points), built by `tools/make-admin1.mjs`.

Natural Earth publishes admin-1 twice: as polygons, and as the boundary
**lines** between them with national borders and coastlines already removed.
The lines are what this map wants. The country fills and their borders are
already drawn, so a province polygon would only repaint the same colour — and
a line cannot run outside its country, cross a neighbour, leave a gap or
change a country's shape. A shared boundary is one feature drawn once, so
Douglas–Peucker on it moves both sides together and nothing comes apart.
Built at `--tol 0.025` (≈2.8 km) with fragments under `--min 0.2°` dropped:
415 835 points down to 39 460, 9.5 %.

The file is bucketed into a 3° grid, each bucket one `MultiLineString` with
its own box, so the same culling that skips off-screen countries skips these.
`projectLayer` computes the visible lon/lat window **once** per commit by
inverting the viewport corners, then culls by comparison — projecting four
box corners per feature instead costs four projections each, which at a
thousand buckets is five thousand a frame (measured p95 19 ms → 42 ms).

Nothing here names a country. Visibility is a function of `--mag`, the
camera's magnification, published each frame: transparent below 2.5×, full by
7×, so the world view is clean and any country that becomes a destination
brings its neighbours' internal structure with it. Below the threshold the
layer is taken out of the tree entirely — a transparent path is still a
painted path, and the world view is where every bucket is on screen at once.

`--mag` reaches exactly one element, the `.geo-admin1` group: `stroke-width`
is inherited in SVG and group opacity applies to the group. A per-frame
custom property invalidates style for every element whose rules read it, and
scaling the *national* border weight the same way was tried and taken out
again — it cost p95 20 ms → 28 ms across all 177 country paths and did not
make Europe read. The admin-1 layer is what does that.

Inside a destination the detail layer's opaque province fill covers these
lines, which is what stops two sets of seams a kilometre apart.

**Cost, honestly:** the typical frame is unchanged at 16.7 ms (60 fps), but
p95 over a leg goes from ≈21 ms to ≈28 ms. The lever is the builder's `--tol`
and `--min`, not the renderer.

### Geographic detail

A country reveals real geography as the camera closes in: its **provinces**,
the **major rivers and lakes** across it and its **larger cities**, real
geometry, per country, in `maps/<id>-detail.json`.

**One geometry per country.** The file's `land` is a single dissolved
country outline, and when it loads it *replaces* the geometry of the feature
the world map already holds (`upgradeCountryGeometry`, guarded by `f.__lod`).
It is a level of detail, not a second shape. Everything that draws or
measures that country reads the one object:

```
          maps/<id>-detail.json  ->  land
                        |
          the country's feature in `features`   (geometry swapped in place)
                        |
   +--------+-----------+------------+--------------+
   |        |                        |              |
 path       .is-destination      #th-spot-cut    measure()
 (fill)     (highlight style)    (the wash's     (the camera's
                                  spotlight       framing)
                                  hole)
```

`.is-destination` is a class on the country's own path, so the highlight
cannot have its own silhouette. The wash's hole is the only other path with
a country shape, and it is cut from the same feature — `tools/`'s check
compares the two `d` strings character for character for fourteen countries
at two zoom levels (`PASS: every country highlights with its own geometry`).
**Three LOD tiers, and every consumer sees the same one.** Nothing is drawn
beside a country to make it look more detailed; the country itself gets more
detailed.

| tier | source | who gets it | when |
|---|---|---|---|
| 1:110m | `world-atlas` countries-110m | every country | at load |
| 1:50m | `world-atlas` countries-50m | the countries around a destination | first time that country is prepared |
| 1:10m | that country's `maps/<id>-detail.json` `land` | the destination itself | first time that country is prepared |

The middle tier is what stops an accurate Netherlands sitting in a blocky
Europe. It is **one 230 kB (gzipped) world topology fetched once**, and only
the countries inside the destination's region are swapped in; the rest of
the world stays at 110m, because the only view that shows it is the world
view, where 110m is three pixels a segment and promoting everything costs
152 ms a commit (measured). It replaced a hand-cut file carrying Thailand
and its five neighbours, which is why every other region was still coarse.

The region is not a list. `regionAround` takes the country's own box and
expands it by what `measure()` already guarantees: every country is framed
to the same share of the viewport height, measured at 1.9× its own height,
so the view is always about the same multiple of the country's size. In
Mercator units, because that is what the projection is linear in, and wider
to the west because the camera parks the country at 66 % of the width. Add
a country to `COUNTRIES` and its surroundings come with it — Japan selects
the Koreas, China, Taiwan, Russia and Mongolia from the same arithmetic.

Promotion is all or nothing, and gated on cost: a region that would add more
than 30 000 vertices is left at 110m. A country that fills a continent flies
to a zoom of barely 1.2 — its "close-up" *is* most of the world, where 110m
is already right. Netherlands costs 3.3k vertices, Thailand 2.9k; Canada
would be 70k. Half a view at one tier and half at another is the thing this
tier exists to stop, so it is never applied in part.

Borders still meet: 50m and 10m are both Natural Earth, and on the
Netherlands' shared land borders the two tiers differ by a median 0.3–0.4 px
at that close-up, p90 1.2–1.4 px, worst 4 px.

`tools/make-country-detail.mjs` builds one — `--name netherlands --iso NLD
--bounds 1,11,48,56 --cities 12 --budget 14000` — taking `land` from
**Natural Earth admin-0** (public domain), the provinces from
**geoBoundaries** (ADM1) and the rivers, lakes and cities from Natural
Earth. Sources cache in `.ne-cache/` (git- and deploy-ignored). The
Netherlands file is 317 kB (791-point outline, 12 provinces, 11 rivers, 3
lakes, 12 cities); Thailand's is 616 kB (3 314-point outline, 77 provinces).

`land` comes from the admin-0 tier rather than the union of the admin-1 ones
because it is **dissolved**: a union would be a dozen polygons whose shared
edges the destination's stroke would draw as if they were coastline. Its
polygons are filtered to the file's window one at a time, which is what
drops the Dutch Caribbean 70° to the west.

geoBoundaries publishes per country, and not always under the same licence —
the Netherlands is CC0, Thailand is ODbL (share-alike). `--provinces ne`
forces the public-domain Natural Earth tier instead, which is what Thailand
is built with.

Two things about that data are easy to get wrong, and both make a country
unrecognisable rather than merely coarse:

- **geoBoundaries ships administrative boundaries, which run out over water.**
  The Wadden Sea belongs to Fryslân, the Oosterschelde to Zeeland — so drawn
  on their own the provinces fill the estuaries in and swallow the islands.
  Natural Earth's are cut to the coastline but carry a tenth of the vertices
  (2 350 for the Netherlands against geoBoundaries' 135 610). So the file
  carries **both**: `land` is the coastline, `provinces` is the detailed
  geoBoundaries geometry simplified to `--budget` vertices with
  Douglas–Peucker, and the province layer is clipped to `land` with an SVG
  `clipPath` built from the same geometry the country feature was upgraded
  from. Silhouette = real coast, seams = full detail, and no boolean geometry
  anywhere.
- **d3-geo reads a ring's winding as which side is inside** — exteriors
  clockwise, holes counter-clockwise, the opposite of RFC 7946. Natural Earth
  happens to ship that way; geoBoundaries, out of shapefiles, does not, and
  a ring wound the other way draws *the whole globe minus the province*. The
  builder rewinds by ring position before writing.

Douglas–Peucker has one trap of its own here: a ring is closed, so its two
endpoints coincide, every perpendicular distance from that degenerate
baseline is zero and the algorithm returns two points — the country
collapses. `simplifyRing` splits each ring at the point farthest from its
start, simplifies both halves and closes the result.

The map loads a country's file when that country is prepared, builds one
`<g data-detail>` once, and re-projects it alongside the country paths — so
the detail is vector at every zoom, never a scaled raster. Which layers are
visible is pure CSS against `--geo`, the 0–1 depth the cinematic publishes
each frame:

| layer | appears at `--geo` |
|---|---|
| provinces (filled) | 0.30 |
| lakes (the destination's own 1:10m) | 0.30 |
| rivers | 0.42 |
| city dots | 0.62 |
| city labels | 0.66 |

Nothing geographic is drawn at the world view, and the thresholds are in
*journey* units, so a country flown to zoom 8 and one flown to 27 reveal at
the same point with no per-country numbers. The provinces are **filled** in
the destination country's tint rather than outlined: the world topology is a
110 m simplification whose coastline is a 16-vertex polygon, and the
silhouette belongs to the country path, which `land` has already upgraded.
This layer only draws what is inside it. Its group is appended after the
country paths — those are opaque, so a detail layer built before them is
painted over, which is exactly what happens if the file is requested before
the topology resolves. The destination objects (dioramas, route, city cards)
are untouched and sit on top.

The detail layer only reads `--geo`; it never writes to the camera.

### The quality rule

The camera magnifies a country by its flight zoom, so the source has to keep
up with it:

    required px/degree = flightZoom × (viewportWidth / 6.5) × π/180 × devicePixelRatio

`__gezMap.quality()` computes supplied against required for every country at
load and warns in the console when a country is short — the whole standard in
one number, checked rather than hoped for. On a 1440-wide 2× screen: Thailand
needs 62 px/degree at its 8.0 and supplies 60 (ratio 0.97); the Netherlands,
flown to 27.6, needs 213 and supplies 240 (1.12). A country with no `closeup`
falls back to the world texture's 11.4 and says so.

`tools/make-country-tile.mjs` is the other half: give it a name, bounds and
the flight zoom and it cuts the crop from NASA Blue Marble Next Generation
imagery (public domain, 240 px/degree, joined across quadrant tiles when the
window spans them), fits the tone against the world texture, writes
`maps/<name>.jpg` and prints the `closeup` block to paste. A JPG from
anywhere else works just as well — it needs a `bounds`, a `px` and a `tone`,
and the tool is only the fastest way to get all three right. Adding a country is that plus its
stops — no rendering change. Source tiles cache in `.bmng-cache/` (git- and
deploy-ignored); `sharp` is a no-save dev dependency.

**Level of detail and memory.** The world texture carries its own mip pyramid
(`terrainMips` / `pickTerrainMip`) for the wide views. A close-up is decoded
and toned when its country is *prepared* — at load, on resize, and when a leg
towards it is requested — never inside a flight, and at most `TILE_KEEP` (2)
stay resident: the one on screen and the one being approached. A dropped
country keeps its image in the HTTP cache, so returning re-tones it in one
draw. The current and incoming destinations are never released, so reverse
navigation always finds its texture.
- **Boundaries stay vector.** The country outlines, the spotlight hole and
  every label are SVG on the projection, not raster — they are re-projected
  per commit, so a coastline is crisp at any zoom regardless of the imagery
  behind it.
- **There is no WebGL here.** The map is d3-geo plus one 2D canvas that the
  strip renderer draws into at full device resolution (`min(devicePixelRatio,
  2)`; 3744 × 2340 for a 1440 × 900 window at 2×, measured backing ratio 2.0),
  and the CRT treatment is CSS layers and SVG filters over it — no Three.js,
  no renderer, no render targets, no composer. The canvas equivalents of the
  texture settings are `imageSmoothingQuality: "high"` on every draw path. A
  CSS transform maps the drawn view onto the wanted one *between* commits so
  the camera stays smooth; at every stop it is the identity matrix and the
  map is a fresh full-resolution raster (verified at world, Thailand and the
  Netherlands). The film treatment costs about 17 % of measured
  detail (`--vf-softness`, `.vf-lens`) by design, applied after a
  full-resolution draw; it is not what makes a country soft.
- **The Netherlands** stops are placeholders on purpose: three empty ones, no
  route, no dioramas, no invented name, programme, date or price. Fill in
  `DESTS_NL` and they become real stops with no other change.
- Phones and iPads are unchanged: no map, no cinematic, no country picking.

The bootstrap script at the top of `<body>` picks the device tier:

- **Card-first page** (`html.gz-simple` + `body.th-noanim`) for touch-first
  devices — `(hover: none) and (pointer: coarse)`, which is what phones and
  iPads report (iPadOS included, even under its desktop user agent), plus any
  window under 760px. No map, no cinematic, and none of their assets: d3,
  topojson, the two terrain textures, the borders file and the world atlas
  are never requested; the 36 landmark icons and 25 labels are never built.
  On tablets the page is wordmark → intro → tour cards (2-column grid) →
  the three stops as tap-to-open cards (`.m-dests`, built from the same
  `DESTS` data the map uses) → contact.
- **Phone page** (`html.gz-phone`, inside the tier above) for card-first
  devices whose shorter screen side is under 600 CSS px whichever way they
  are held (iPhones, Android phones; `?view=cards` in a narrow window too):
  wordmark → tour cards → contact, and nothing about the route — the stops
  section is never built (`simpleDestinations()` returns before it), no
  route, markers, dioramas or labels exist on the page. The four existing
  cards become magazine covers you swipe through (`THE PHONE PAGE` in the
  stylesheet): the photograph fills the card, the tier — Gezgin Tarzı,
  Komfor, Lüks, Özel Aile Turu — is the headline over a dark gradient, the
  itinerary the deck, dates/nights/stay one dotted line, availability and a
  40px "Tur sayfasını aç" pill below. Same markup, content and tour pages.
  Cards (76 vw, 30 px gap) snap to the left edge so ~16 % of the next one
  peeks in, blurred and faded: `simpleDestinations()` wraps the row in
  `.m-row`, sets the scroll cue's own chevron (`.scroll-cue__arrow`,
  verbatim markup, class, stroke, glow and 3.2 s drift) in the gap between
  the card in view and the next, turned to point right by a rotated
  wrapper (`.m-next`, decorative, no tap), and one IntersectionObserver
  that marks the card at least half in view `.is-active` — every other
  card is blurred/faded, the row's right 56 px fade under a mask. The arrow
  disappears on the last card. No scroll handler, no loop.
- **Cinematic page** for everything with a mouse or trackpad (MacBooks,
  Windows laptops, desktops). Unchanged.
- `prefers-reduced-motion` on a desktop keeps the older static layout: the
  map drawn once, cards in a centred grid, no camera.

`?view=cards` or `?view=map` on the URL forces either page — useful for
checking the phone layout from a laptop.

### Country colours

Twelve muted atlas tones, dealt by the adjacency colouring (`data-tint`), so
no country touches one of its own. The colouring guarantees *different from
your neighbours*; it cannot know whether a tone belongs on land at all. One
of the twelve did not: `#7d9d95`, a muted teal sitting next to the SEA's own
`#5f8794`, so whichever country drew it read as water. India showed it — a
subcontinent of cool blue among Pakistan's pale olive, Nepal's mustard,
Bangladesh's sand and China's sage. It is now `#c4a46b`, the muted saffron
the set was missing, which keeps the twelve distinct and puts every land tone
in the same warm band. One value in the palette; no country is named anywhere
and the colouring itself is unchanged.

### Click a country

**Scrolling goes to contact; clicking goes to a country.** Those are two
different interactions and neither is a prerequisite for the other. The
country stop only exists on the timeline once a country has been *clicked*,
which is what `countryEntered` tracks:

```
no country   world 0 ..................... contact 2    camera holds at the
                                                        world view, page scrolls
a country    world 0 ... country 1 ....... contact 2
```

`stopAfter(phase, dir)` skips the middle index when no country is entered, so
one scroll down from the main page lands on contact with no country cinematic
in between, and one scroll up comes straight back. `camViewOf` returns 0 for
the whole leg in that case — the map simply stays at the world view. A
country that *was* entered keeps its own leg out to contact and back, and
scrolling up from contact returns to it before the world. One master progress
either way, so everything derived from it still reverses for free. The old mouse icon, "Keşfetmeye devam et" line and
down arrow are **removed**, not hidden: an instruction to scroll down would
now be a lie. What is left on the world view is the one thing the reader
needs, "Keşfetmek istediğin ülkeye tıkla / Click the country you want to
explore".

**A country with no tour does not fly.** Availability is the tour data
itself — `hasTour(C)` is `C.dests.length` — so nothing duplicates the rule.
Clicking one leaves the camera exactly where it is and answers in place, in
the hover tooltip reskinned as map editorial: "Şu anda bu ülkede tur yok /
No tours available here", at the point that was clicked, for 2.4 s.

**The logo is Home.** From anywhere in the cinematic it lands back at the
opening world view on the same timeline (`__gezNav.goHome()`), walking the
stops it has to. No reload; the `href` is only there for a middle-click.

**`?debug=nav` logs the navigation state.** Development only — nothing records
or prints without it. Every state change and, more usefully, every *refused*
gesture goes in with its reason, because "nothing happened" is the hardest
thing to debug from a description. `__gezNav.log` returns the ring buffer:

```
pick -> WORLD   landed -> COUNTRY   wheel dir1 -> COUNTRY
landed -> CONTACT   wheel dir-1 -> CONTACT   landed -> COUNTRY
pick refused (a shot is already flying)
```

The probe is for **clicks only**. Wiring it into hover cost 25 `geoContains`
sweeps over 177 countries on every rAF the pointer moved in — every sample
over open ocean misses, so every sample paid the full probe. Hover uses the
exact point; `featureNear` serves `onMapClick` and `hitTest`. A per-gesture
affordance must never sit on a per-frame path.

**A fifteen-pixel country is clickable.** At the world view the Netherlands
is 15 × 18 px and its antialiased fill is wider than the polygon under it, so
a click that looks dead centre can land just offshore — measured at 2 in 20,
and a miss produced *nothing at all*: no flight, no note, no feedback. The
hit test now probes 3/6/9 px around a point that misses, and prefers a
country the reader can actually travel to when one is inside that radius.
Availability comes from `COUNTRIES` itself, so it has one source. The exact
hit still wins whenever it is a destination, and whatever was genuinely under
the point is still the fallback. Measured after: 20/20 for the Netherlands,
Thailand and India.

**A click is never swallowed by a flight.** `onMapClick` used to be gated on
`pickPaused`, the flag that stops *hover* picking while the camera moves —
hovering costs two forced layouts and a repaint inside the moving layer, a
click costs one `geoContains` sweep. A country clicked during a flight simply
vanished with no feedback, which reads exactly like the navigation being
stuck. It now reaches `pickCountry`, which refuses it and says why in the log.

**Touch drives the same controller.** `onTouchMove` counts a swipe from 24 px
and calls the same `requestShot`, so a tap on a country then a swipe up gives
COUNTRY → CONTACT on a touch screen. Phones and tablets with a coarse pointer
get the card-first page instead, by design, and never reach this controller.

**Nothing is selected at the world view.** `clearActiveCountry()` runs when a
shot lands at phase 0, so the country is remembered for the whole of the
country ↔ contact leg and only there. `__gezNav.country` reports `null` at
the world view.



The world map is the navigation. Clicking a country flies to it and shows its
content; there is no fixed order and no country has to be visited on the way
to another.

```
WORLD  --click a country-->  COUNTRY(CO)  --scroll down-->  CONTACT
  <--------- scroll up ----------  <--------- scroll up ---------
```

The chain used to be four stops in a fixed order — world, Thailand,
Netherlands, contact — so the Netherlands could only be reached through
Thailand, and a third country would have meant a fifth stop. `SHOTS` is now
three: **world, country, contact**, where "country" is whichever one `CO`
holds. The country is data, not a position. `camViewOf` lost its folded
middle leg with it (`p <= 1 ? p : 2 - p`), as did `easeLegPair` and the
mid-flight country swap at p=1.5.

The click is resolved against **the same country features the map draws** —
the same objects the fill, the border, the admin-1 clip and the spotlight
hole come from. `onMapClick` reports which feature was hit; `pickCountry`
decides what it means, and refuses while a shot is running or anywhere but
the world view. One controller, one timeline, one loop: `pickCountry` ends in
the existing `goTo("country")`.

**A country with no tour is still a destination.** `countryFor` builds an
entry from the map's own feature — key, ISO, both language names from the
same tables the tooltip uses — with an empty `dests`. Everything downstream
reads it exactly like Thailand's: the stage builds empty, `measure()` derives
the flight zoom from its projected bbox, the global admin-1, rivers and water
layers are already there. `body.no-tour` swaps the tour cards for the
placeholder, which names the country in whichever language is on. That
placeholder used to be hardcoded to `body[data-country="netherlands"]`.

`__gezNav` gains `country` (the active key) and `progress` is now 0–2.

### The navigation contract

`thailandHeroZoom` is the only controller. **Scroll moves a target; the camera
damps toward it.** That is the whole model:

    onWheel  ->  target = clamp(target + deltaY * SENS, 0, LAST)
    frame    ->  camP += (target - camP) * (1 - exp(-dt / TAU))
    render   ->  everything is a pure function of camP

so both directions are one expression, a reversal is the target moving the
other way — nothing to cancel, nothing queued, no animation to wait out — and
every pixel of input counts, including a trackpad's momentum tail. `SENS`
1/900 (a leg is one comfortable gesture), `TAU` 0.2 s.

When the wheel goes quiet for `SNAP_QUIET` (140 ms) the gesture **commits**:
if it carried the target `COMMIT` (0.06) or more in one direction it settles
on the next stop that way, otherwise it springs back to the stop it started
from. So a deliberate flick always lands a stop, a stray touch costs nothing,
and the journey still comes to rest on world / Thailand / Netherlands /
contact. `camP` is set exactly equal to the stop's value once within 0.0004,
so both directions converge on bit-identical camera states.

This replaced a shot-based controller — a scroll started a 2300 ms eased
flight and input was locked until it landed. Two measured consequences, which
is what the scrolling felt like: `power4.inOut` spends its first 22 % of
*time* on 1.9 % of the *distance*, so for ~500 ms after a scroll the camera
visibly did nothing; and on a trackpad 83 % of wheel events arrived mid-flight
and were swallowed. Neither is reachable by tuning easing — they are the shot
model itself.

The rest of the contract is unchanged: the document is locked
(`html.gz-cinematic { overflow: hidden }`) so the browser never scrolls the
home page itself; `applyPageScroll` writes only while the camera is moving;
`onScroll` only re-derives `camP` from a foreign programmatic scroll and never
writes the page; wheel/touch ownership is decided on the SIGN and prevented
from the first event (browsers latch a gesture on its first event); arrow /
page / space keys request whole stops; `tick` is fenced (a failed frame
settles the camera on a stop) and `startLoop` restarts a loop that has not
ticked in 1 s; read-only `window.__gezNav` (`progress`, `target`, `state`,
`direction`, `flying`, `view`, `stops`, `goTo`, `subscribe`) is what visual
code consumes; `?debug=nav` loads `nav-debug.js` (not deployed). The copyright
footer is absolute inside the contact stop, so there is no scrollable tail.

Any new visual work must not add wheel/scroll/touch/key listeners that move
things, call `scrollTo` on the home view, or start rAF loops that write to the
map, route or cards.

## The orange, and what wears it

One token, `--accent: #d96a4e`, with `--accent-hover: #c05b42` as its darker
sibling. Nothing else in the site is orange, and no new orange has been added.

Three things carry it, and they are the three things the reader is meant to
act on:

| | what it is |
|---|---|
| `KEŞFETMEK İSTEDİĞİN ÜLKEYE TIKLA` | the only instruction the world view gives |
| `TUR SAYFASINI AÇ` | opens the tour page |
| `Rezervasyon Yap` | the booking CTA |

The booking CTA is the orange **plate**, not orange text: it used to be
`--accent` type on the same teal gradient every secondary surface wears, which
measured **2.25:1** and did not read as the primary action. It is now
`--accent → --accent-hover` with `--bg-white` cream type, measured at
**3.58:1** on the rendered button (`scratchpad/prof/ctacontrast.js`). The teal
toggle, the price, the tabs, the cards and the panels are unchanged — only the
booking action is orange.

3.58:1 clears WCAG AA for large text but not the 4.5:1 for 15px/600, and
neither orange in the palette is dark enough to reach it: `--accent-hover`
alone is 4.02:1. Closing the gap means either a darker orange (a new colour)
or 18.66px/700 type (the large-text threshold). Both are open choices, not
oversights.

The world instruction is set about a third larger than it was
(`clamp(0.84rem, 1.35vw, 1.06rem)`, 600, tracking 0.32em) and sits 16vh up
rather than 13vh, in open ocean below the Atlantic. Its read on the water
comes from a tight dark halo under a wider one — no plate, no box, no border,
no arrow. The text is the existing i18n node; the strings did not change.

## The vintage film / CRT treatment

The analog look is one CSS block (`/* ===== VINTAGE FILM */` in
`index.html`), fourteen fixed, pointer-events-free `<div>`s at the end of
`<body>`, one inline SVG filter (`#vf-crt`) and a four-line feature gate in
the bootstrap. No canvas, no loop: every moving part is a compositor-only
animation (opacity or transform); the rest rasters once or runs as a
backdrop pass on the compositor. It is built as a display, in this order:

| Layer | z | What it does |
|---|---|---|
| `.vf-scan` | 6 | 200 straight hair-thin lines, four intensities cycling; the tube above bows them; opacity swings slowly (`--vf-flicker`) |
| `.vf-phos` | 6 | a 3 px RGB triad tile at a whisper of opacity (felt as "not an LCD", not seen) |
| `.vf-crt` | 7 | **the tube**: a backdrop pass through `#vf-crt`, an SVG `feDisplacementMap` whose 192 px map pulls every pixel toward the centre by an amount growing with r² — the picture bulges, lines bow, corners compress. One primitive on purpose: each primitive is a full-viewport GPU pass repeated every frame anything on screen changes (the wake canvas alone damages the whole viewport), and the earlier red-only second displacement + merge passes + quarter-pixel blur halved the frame rate on a 2x display; the blur's softness now lives in `--vf-softness`. Chromium only (`html.crt-ok`, set by the bootstrap when `backdrop-filter: url()` is supported); `--vf-curve` is the corner displacement in px, copied onto the filter's `scale` once at load; 0 disables the layer |
| `.vf-grade` | 7 | `backdrop-filter: sepia() saturate() contrast() brightness() blur()` — saturation and contrast above 1; the colour comes from the two tonal layers below |
| `.vf-tone` | 7 | deep teal, `multiply`: charcoal-teal shadows, deeper greens and ocean; its opacity swings ±`--vf-flicker-lum` over 7 s — the set's electronics |
| `.vf-haze` | 7 | dim warm light, `color-dodge`: cream/amber highlights, black stays black; breathes and drifts |
| `.vf-halo` | 7 | phosphor glow. Under `html.crt-ok` it is a backdrop pass through `#vf-halo` (an SVG filter: the picture's highlights, blurred 9 px, warmed, screened back over the picture — light bleeds out of clouds, ice, sand, icons and labels; darks untouched; `--vf-halation` is the glow's alpha, written by the bootstrap). Elsewhere the function-filter version at half opacity, which can only veil (a plain backdrop-filter result replaces the backdrop; it does not blend onto it) |
| `.vf-lens` | 7 | a stronger backdrop blur masked to the perimeter, minus a soft pocket over the scroll cue (its 9 px caption smeared under it; the pocket tracks the cue's own offsets) |
| `.vf-roll` | 7 | **the refresh band**: a backdrop pass (brightness −27 %, saturate .86, contrast 1.04) on a strip 28 vh tall, feathered by a mask, travelling bottom → top in `--vf-roll-speed` (12 s) and restarting from below the bottom; one band on screen |
| `.vf-frame` | 10987 | edge shading only: tall centre-clear vignette, corner pools, side fall-off, a light lift top right (the painted "gate" that used to fake the corners is gone) |
| `.vf-leak` | 10989 | amber/copper/gold along the right edge and lower right, a faint cool glass sheen on both sides and the top; nothing orange on the left |
| `.film-grain` | 10990 | photographic grain: 3-octave fractal noise, `soft-light`, stepped drift |
| `.crt-frame` | 10999 | **the television** (`/* ===== THE TUBE */`): one fixed inline SVG whose hole is the screen. `crtTube()` beside it generates the face in px from the viewport — each side a quadratic arc bowing outward (`bx`/`by`), each corner a cubic whose handles continue the arcs' tangents at 0.92 r (a superellipse that hugs the frame; a circle would be 0.55), r = min(9 % w, 14 % h, 135 px, 2.5 × logo-offset + 24) so the logo, switch, cue and chat button stay on the glass by ≥ 3 px (refit on `load`, since the header settles after the script runs) — and writes it into: the set's body (evenodd, `#0c0a09`), an 18 px bevelled charcoal bezel lit top-left with a lip highlight on its outer edge and a hairline rim where it meets the glass (8 px inset at the middle of each side), and on the glass side (clipped to the face) a 64 px recess shadow, four corner pools, low-frequency warm-light / cool-dark luminance noise, a two-band window reflection down the left third and a soft top-left gloss that follow the curve; fine signed grain over bezel and perimeter alike. The textures are masked by the face stroked 300 px wide and blurred 46 px, so they fade to nothing by ~200 px in and the centre stays clean (centre luminance unchanged to 0.1). A CSS `clip-path` on the document would scroll away with it; this is why it is a viewport-fixed frame with an exact hole rather than a clip. Rasters once per resize; measured 0 per-frame raster while the plane moves. Under the plane (z 11000), over the wake (10998) |
| `.vf-noise` | 10991 | electronic noise: fine one-octave noise, `soft-light`, 24 steps/s |
| `.vf-dust` | 10992 | specks, hairs, a faint scratch; stepped, brief blinks |

Everything of the page itself (cards, header, form: z ≥ 8) sits above all
of the z-7 passes and stays sharp and untinted. The card photographs get
the grade as a static `filter`; the neutrals are warmer (`--bg-cream`,
`--bg-white`, `--paper-rgb`).

**Tune in one place** — the `:root` block under `VINTAGE_EFFECTS`
(21 variables, ranges in the comment). Per-frame GPU cost during a flight
is the backdrop passes: tube (`--vf-curve`), grade/lens/halation
(`--vf-softness`, `--vf-lens`, `--vf-halation`) and the band strip; zero
them in that order if an old integrated GPU ever struggles. Phones and
iPads (`html.gz-simple`) get the graded photos, the edge shading at 70 %
and half-strength grain only — no television frame. Reduced motion stops
every drift, the band and the noise. Safari gets everything except the
curvature pass (the frame itself is plain SVG and shows everywhere).

Generated artwork: the scanlines, the phosphor tile, the noise
tiles and the leak mask are data-URI SVGs; the displacement map is an
inline base64 PNG (192², ~65 KB). If you regenerate any of them,
percent-encode `#` and `%` — a literal `#` ends the URL and the image
silently fails.

## Cold start

The reported symptom was: leave the site for several days, open it, and the
first session is heavy; use it or reload a few times and it comes back. That
is the signature of a cold HTTP cache, and it was measured rather than
assumed.

**It is not a leak and not a duplicate loop.** Twenty `World → Thailand →
World` cycles, measured (`scratchpad/prof/leak.js`):

```
                 nodes   paths   heap
after load        5350    3225    40 MB
after 5 cycles    5350    3225    64 MB
after 10 cycles   5350    3225    64 MB
after 20 cycles   5350    3225    64 MB
cycle wall time   first 5 avg 8649 ms, last 5 avg 8650 ms
frames after 20   p50 16.7 ms, p95 16.8 ms
```

Nothing accumulates. The render loop already guards re-entry, clamps its
delta to 50 ms, and stops itself when idle (`rAF callbacks/s: none` at rest),
so the "huge delta after an inactive tab" class of bug cannot occur here.

**What it was: 915 kB gzipped of map data, fetched during startup, that the
first frame does not need.** `admin1-lines`, `rivers-lines`, `water-50m` and
every country's detail file were all requested while the world topology was
still arriving, so the map queued behind them. Measured to a drawn map on a
throttled connection:

| | before | after |
|---|---|---|
| fast 4G (9 Mbps, 60 ms) | 4447 ms | **2530 ms** |
| slow 4G (4 Mbps, 150 ms) | 7508 ms | **5015 ms** |

The fix is a dependency gate, not a timer. `requestIdleCallback` was tried
first and did nothing (7503 ms against 7508 ms): on a slow link the main
thread *is* idle while it waits for the network, so the callback fires at once
and the bytes still race. The heavy assets now wait for
`gezeceyik-map-ready` — the world view actually being on screen — so
`countries-50m.json` gets the link to itself, and the rest arrives while the
reader is looking at the map. Asking for a country directly still fetches
immediately; a leg never starts behind the queue.

**And the headers.** `vercel.json` matched images and fonts but nothing
matched `/maps/*.json`, so 2.9 MB inherited Vercel's default of
`max-age=0, must-revalidate` and was revalidated on every load. It now gets a
week of freshness and a month of `stale-while-revalidate`, so a reader
returning after days is served from disk instantly while it refreshes behind
them, and a regenerated file is still picked up.

Two things worth knowing and not fixed here:

- `index.html` is 1.02 MB, **667 kB of it inline JavaScript**. V8 must parse
  and compile all of it on a cold start, and its code cache lives with the
  cached HTML — so when that entry is evicted after days, the compile is paid
  again. Moving the script to an external, long-cached file would help, but
  this is a deliberately single-file site, so it is a decision rather than a
  bug.
- The HTML itself is still `max-age=0, must-revalidate`. Relaxing it would
  make returns instant, at the cost of one stale load after a deploy.

Diagnostics: `?debug=nav` (panel from `nav-debug.js`, excluded from
deployment) shows the navigation state, every wheel/scroll/touch/resize
listener registered since load, rAF callbacks per second, frame p50/p95, and
DOM node/path counts. It warns on a second wheel owner or an unexpected loop.
There is no WebGL here, so there are no draw calls, triangles, geometries or
textures to count.

## Hover is temporary, a click is not

Two states that look similar and are not.

**The no-tour answer is a clicked state.** It used to be a flash: a 2400 ms
timer took it down, and `clearHover()` took it down sooner. That matters
because `clearHover()` runs on pointer-leave, on `schedulePick` whenever the
pointer is over chrome (which now includes the destinations panel), and on
*every* `applyView` redraw -- so moving the mouse at all dismissed the answer
to a deliberate click.

It is now held apart from the hover. `clearHover()` leaves a sticky note
alone; `clearNote()` takes it down, and only navigation calls it: entering a
country, leaving for the tour page, or any shot starting. The country
highlight still follows the pointer underneath it -- the note only owns the
tooltip element, which is why the early return in `applyHover` moved below the
highlight instead of above it.

**The destination rows are a hover state.** `.dest-item:hover` fills with
`--accent` and sets the ink to the same dark the map's note card uses; one row
at a time, which is what `:hover` gives for free. It is inside
`@media (hover: hover) and (pointer: fine)` so a tap on a phone cannot leave a
row stuck orange, and `:focus-visible` carries the same treatment on every
device. 180 ms, background and colour only -- nothing reaches the map, the
camera or the geometry.

Measured on the rendered row through the CRT: plate `rgb(212,112,86)`, ink
`rgb(45,58,38)`, **3.58:1**. That clears AA for large text but not the 4.5:1 a
11.2px semibold would want, and it is the same ceiling the booking CTA has --
no orange in the palette is dark enough. Noted rather than silently traded.

The airport options in the departure modal answer the same way
(`.departure-option:hover`): same `--accent` fill, same `#23301d` ink, same
0.18s, same `@media (hover: hover) and (pointer: fine)` scope, same
`:focus-visible` fallback. The teal hover they used to carry
(`--primary-glow` border, white fill, cool shadow) is gone; the lift stays but
goes warm with the rest. They sit on a light panel rather than the dark map,
so the same two colours measure **4.05:1** there against 3.58:1 on the map --
the CRT grade is the difference. Nothing else in that modal changed, and these
buttons have no selected state to protect: a click confirms and closes.

Verified by `scratchpad/prof/notehover.js` (12 assertions): the note survives
the pointer crossing the map and the panel, outlives the old timeout, never
moves the camera; exactly one row is orange at a time and clears on leave;
clicking a destination still runs the one transition and spends the note.
Both languages checked -- `Destinasyonlar/Destinations`,
`Şu anda bu ülkede tur yok` / `No tours available here`.

## City labels and the camera

The detail layer's city names are SVG `<text>`, so they are vector at every
zoom -- there is no label texture to go soft, and nothing to raise the
resolution of. The problem was the opposite of blur: `font-size` was a flat
`6px` in the layer's user space, and the map is RE-PROJECTED rather than
scaled, so 6px stayed 6px on screen whether the camera was at 1x or at the
Netherlands' 26.6x. Measured:

```
                 --geo    --mag   font-size   on screen
world view       0.000     1.00       6px        7 px
mid-flight       0.806    25.49       6px        7.5 px
Netherlands      1.000    26.63       6px        7 px
Thailand         1.000     8.00       6px        7 px
```

The land grew; the names did not.

They now ride `--geo`, the camera's own 0..1 depth into a country, which the
render loop already publishes on this layer and which the opacity has always
read. That matters for cost: it is the same elements in the same frame with
one more property, so it adds no loop, no listener, no JS and **no new style
invalidation**.

```
font-size:    calc(6px + var(--geo, 0) * 1.9px)     6 -> 7.9px  (+32%)
stroke-width: calc(2.8px + var(--geo, 0) * 0.9px)   2.8 -> 3.7px
```

Keying on depth rather than zoom is what makes it one rule for every country:
Thailand at 8x and the Netherlands at 26.6x both land on 7.9px. It is smooth
in both directions because `--geo` is, and it reverses for free.

Geography is untouched: `projectDetail` places each label at a fixed +4/+3 px
offset from its projected point, so a larger glyph grows from the same anchor.
Frame cost after the change is unchanged (p50 16.7 ms, p95 50 ms, scale max
1.17-1.18, 0 soft frames).

Known and pre-existing: Haarlem and Amsterdam overlap slightly. They are 20 km
apart and overlapped before this change; the larger type makes it marginally
more visible. There is no label collision system.

## The pixelation during a flight

Between redraws the whole map layer rides a CSS transform, and `#world-map-cam`
declares `will-change: transform, filter` -- so the browser scales the raster it
already has rather than re-rasterising. The visible softness is therefore
exactly one number:

```
k = wanted zoom / drawn zoom
```

On the old fixed 120 ms timer, measured per frame off the layer's own
transform:

| | scale p95 | scale max | frames past 1.25x |
|---|---|---|---|
| Thailand (zoom 8) | 1.24 | 1.39 | 7 |
| Netherlands (zoom 26.6) | **1.42** | **1.63** | **20** |
| India | 1.16 | 1.26 | 1 |

1.63x is every pixel blown up by nearly two thirds, it scales with flight
depth, and the settle redraw at the end is the snap back to sharp. That is the
pixelation, and it is a measurement rather than an impression -- the number
comes off the transform, so it does not depend on the GPU.

**It is not dynamic resolution scaling.** Nothing lowers DPR: the only
`devicePixelRatio` reads are `Math.min(dpr, 2)` caps on the terrain canvas and
the cursor wake, both constant for a whole shot. There is no quality system to
disable.

### Commit on drift, not on a clock

A shorter fixed timer fixes the sharpness and spends the frames in the wrong
place: early in a flight the camera is barely zooming but the whole world is on
screen, so a commit is at its most expensive and buys almost no sharpness. The
redraw now fires when the layer has actually stretched:

```
REDRAW_MS     120   ceiling, so a slow pan still refreshes
REDRAW_MIN_MS  45   floor, so it cannot storm
DRIFT_MAX    1.18   …or as soon as k passes this
```

And the country cull was the reason a short cadence was unaffordable: it
projected four corners of every country's geographic box on every motion
commit -- **964 projections to answer a question four inversions already
answer**. It now shares `visibleWindow()` with the line and water layers.

| | before | after |
|---|---|---|
| Netherlands scale max | 1.63 | **1.18** |
| Netherlands frames past 1.25x | 20 | **0** |
| Thailand scale max | 1.39 | **1.18** |
| Thailand frames past 1.25x | 7 | **0** |
| frame p50 | 16.7 ms | 16.7 ms |
| frame p95 | 33.3 ms | **50 ms** |
| worst frame | 100 ms | 100 ms |

The p95 is the honest cost: sharper frames are more frames of real work, and
`DRIFT_MAX` is the one constant that trades between them. Raise it for frames,
lower it for sharpness. Measured in headless Chrome on a software rasteriser,
so the absolute frame numbers are pessimistic against a real GPU; the scale
figures are not.

20 transitions after the change: nodes 5350 and paths 3225 flat, first-5 max
96.7 ms against last-5 93.4 ms, map and panel clicks identical.

## The settle commit

The worst frame of every country leg was the one *after* the camera stopped.

During a flight `projectLayer` culls by the inverted viewport, and by the time
the Netherlands is framed at 26.6x that leaves 15 admin-1 buckets, 11 river
buckets and 1 lake on screen out of 1231, 825 and 412. The settle commit then
re-projected **all 2468 of them**, off screen and invisible, in one frame.

```
                       mag    admin1   rivers   water
during the flight     26.63       15       11       1
settle (before)       26.63     1231      825     412
settle (after)        26.63       15       11       1
```

Countries are still re-projected in full at settle -- 241 paths, and they are
what `measure()` reads a bbox from and what the hit test walks, so they have to
be current whether or not they are on screen. Nothing but the screen reads the
decorative layers, so a culled one may stay empty; the next motion commit
re-projects whatever has come into view.

| | before | after |
|---|---|---|
| Netherlands p95 | 33.3 ms | **16.8 ms** |
| Netherlands worst frame | 133.4 ms | **83.3 ms** |
| 20 transitions, worst | 136.6 ms | **93.4 ms** |

### It is not the neighbours

The report was that entering a country near the current one lags more. Measured,
it does not:

```
                neighbours shipped            p50     p95     max
thailand         0 countries,      0 pts     16.7    33.2   133.3
netherlands     13 countries, 10 668 pts     16.7    33.3   133.4
```

Identical, before the fix. `setNeighbourTier` -- the one place surrounding
countries are touched -- costs **8.3 ms** for the Netherlands' thirteen and
0.1 ms for Thailand's none, once, at the click. The surrounding countries are
never rebuilt, re-projected per frame, or individually animated; what changes
is a geometry pointer and one repaint each. The variable that actually
predicted the cost was how much of the decorative line geometry the settle
commit re-projected, which was the same 2468 elements whichever country was
entered.

## The transition hitch

The lag entering a country was real and reproducible: a single frame of
250-267 ms at the moment of the click, before the camera had moved. Measured
frame by frame (`scratchpad/prof/legprofile.js`).

**Root cause: `d3.geoContains` over all 241 countries, up to 25 times, on one
click.** `featureNear` tries the exact point and then, on a miss, probes 3/6/9
px in eight directions -- a targeting aid for countries fifteen pixels across.
Each probe called `featureForPoint`, which walked every feature and ran
`geoContains` on it, every ring of every MultiPolygon. A CPU profile of the
900 ms after a click attributed ~177 ms of the 250 ms hitch to
`t.geoContains` alone.

Two things made it worse than it needed to be:

1. **Every feature was tested.** Each one already carries `__bbox`, the
   lon/lat box `cacheFeatureBox` computes when its geometry changes. A point
   outside that box cannot be inside the polygon, so rejecting on four
   comparisons is exact rather than approximate, and it turns 241
   `geoContains` calls into a handful. A box spanning the antimeridian comes
   out as the full -180..180, which is permissive: it can cost an extra
   `geoContains`, never a missed country.
2. **The map answered clicks that were not its own.** `onMapClick` is on the
   window, so clicking the destination panel ran a full hit test as well as
   the panel's own handler -- both answering the same click.
   `pointerIsOverContent` now covers the panel and the header.

Measured, world -> country:

| | before | after |
|---|---|---|
| Thailand p95 | 49.9 ms | **33.4 ms** |
| Thailand worst frame | 250 ms | **133 ms** |
| Netherlands worst frame | 266.6 ms | **133 ms** |
| the click frame itself | 266.6 ms | **50 ms** |

Twenty transitions, alternating map click and panel click:

```
            p50     p95     max
first 5    16.7    43.3   136.6
last 5     16.7    40.0   133.3
map clicks           p95 41.7  max 135.0
panel clicks         p95 41.6  max 133.3
nodes 5350 and paths 3225, flat throughout
```

No drift, and the two ways in measure the same -- which is what sharing one
`enterCountry` is for.

What is left is not the map code. After the fix the whole 3.6 s leg holds
about 210 ms of JavaScript (~6% of one core) with no single dominant cost;
the remaining 100-133 ms frames are the browser's own style, layout and
raster work as the line layers cross their visibility thresholds and at the
settle commit. Reducing those further means drawing less, which is the one
thing this is not allowed to do.

## Deployment

Vercel, from the `main` branch. `vercel.json` currently redirects every
path except `/api/*`, `robots.txt`, `sitemap.xml`, `favicon.svg` and
`og-image.jpg` to `coming-soon.html`. **To launch, delete the two entries
in `"redirects"`** and redeploy; nothing else changes. `coming-soon.html`
carries `noindex`, `index.html` is indexable.

Requirements: Node 20+ on the function runtime (nodemailer 10), and the
email variables above set in the Vercel project, otherwise the API answers
503 and the forms show the fallback address.

### Checking email delivery

`npm run email:test` sends one real message through `api/booking.js` with
the `.env` credentials and prints the API verdict (`HTTP 200 {"ok":true,
"via":"gmail"}` on success). The dev server re-reads `.env` on every
submission, so a freshly pasted key works on the next click. Failures are
logged with the SMTP code (`535` + `EAUTH` = the App Password is wrong or
2-Step Verification is off).

## Assets

`world-terrain-map.jpg` is the 4096-wide version of an 8192×4096 master
(the renderer never drew above 4096; the master is in git history at
commit `8f282c7` if a re-export is ever needed). `backpacking-hero.avif`
(2400px) is the tour hero; `backpacking-card.avif` (900px) is the same
photograph at card size. `og-image.jpg` is 1200×630 for link previews —
keep it JPEG/PNG, scrapers do not read AVIF.

## Cards on the screen, not in it

The vintage-film stack is split by z on purpose: the tube, the grade, the
tone, the haze, the halation, the lens and the refresh band are **backdrop**
passes at z 7, the scanlines and phosphor at z 6, and the page's own UI at
z 8 and above — so the picture is filmed and the UI is not. The gate, the
leak, the grain and the dust ride above everything at z 10987-10992, which is
what still ties a card to the set.

Two layers were on the wrong side of that line. `#th-dest-layer` — the three
city labels — was a **body** child at z 3, i.e. inside the picture, so the
optics ran straight through it: the surface measured a row-ruling amplitude
of **2.75** against the map's 1.5-2.0, the same CRT as the terrain, and the
type was literally scanlined. It is now parented into `.page-layer` at z -1
(see `thailandHeroZoom`), which puts it in the z 8 group behind the card panel
and the header where it already sat. Measured after: **0.55**, about 30% of
the background — the residue is the grain and the leak, which is the point.
The tour cards were never affected (0.82 before, 0.82 after; a 1 px border
edge with a single transitional pixel) and are unchanged.

`.tz-card` picks up the same paper fibre the tour cards carry, so leaving the
tube does not leave the card with no film at all: px-to-px amplitude 1.80
before, 1.75 after — the texture swapped, not removed. `.landing-preview__media`
drops to half the sepia and gives back the `brightness(0.96)` the grade was
taking off the print.

Nothing in the film stack itself changed: every `--vf-*` value, every layer's
z and blend mode, and the map, camera and transitions are untouched. Frame
cost p50 16.7 ms / p95 16.8 ms across a country entry, the same as before.

`.thailand-zoom-stage` also gained `pointer-events: none`. It is a 100vh
layout spacer with the default pointer events, so it was swallowing every
click aimed under it — the three city cards set `pointer-events: auto` on
arrival, started their ring animation and never fired, because
`elementFromPoint` at a card's centre returned the stage. Its one interactive
descendant turns its own pointer events back on.

## A travel map is not an atlas

`tools/make-country-detail.mjs` kept the **largest N cities by population**,
which for Thailand is Udon Thani, Khon Kaen and Nakhon Ratchasima — correct,
and not why anyone opens this site. Krabi is 31k; Hua Hin is 50k. Population
is the wrong signal and Natural Earth carries no better one, so `--pick`
takes an ordered, tiered list instead:

    --pick "Bangkok:1;Phuket:1:left;Krabi:2;Pattaya:2@100.8825,12.9276"

`tier` (1 strongest, 3 subtlest) travels with the city into the geography file
and drives the label's weight; `:left` hangs the name off the left of its dot;
`@lon,lat` supplies a place the populated-places set does not carry at all —
**Pattaya and Ko Samui are both absent from it**, and naming their provinces
instead (Chon Buri, Surat Thani) is the atlas answer, not the travel one.
Without `--pick` the rule is unchanged, which is what every other country
still uses: the Netherlands' twelve are untouched.

The three tiers are two numbers each on the one expression the labels already
had, so the camera still drives every name from the single `--geo` it
publishes per frame: 7 → 9.6 px at tier 1, 6 → 7.9 px at tier 2 (what every
label was), 5.4 → 6.8 px at tier 3, which also arrives later so the map is not
ten names at once on the way in. No new rule runs per frame, no loop, no
listener.

`side`, `dx` and `dy` move the **word**, never the coordinate. They exist
because the three destination illustrations live in the route SVG at z 2 while
the map is at z -1, so the art paints over any name it covers: seven of the
ten labels were being clipped by it. Measured by shooting the view with the
route layer on and off and counting changed pixels inside each label's box,
the worst cases went 25.3% → 6.7% (Krabi) and 24.3% → 0% (Hua Hin); what is
left on Bangkok, Phuket and Chiang Rai is the flight path crossing the halo,
which is a line a map is allowed to draw over a name.

**Krabi is the one that does not resolve.** It is 55 km from Phuket, and at
Thailand's 8x the Phuket illustration covers its true position; no offset
small enough to still be true gets it clear. It is left at its best measured
placement. The real fix is structural — moving the city-label group above the
route layer so the map's own names outrank the decoration — which is a change
to where labels live, not a nudge.

## The dark shapes in the North Sea

Reported three times as "black polygons / land fragments / geometry artifacts
around the Netherlands". They were none of those. There is no duplicate mesh,
no leftover transition geometry, no triangulation spike, no z-fighting and no
fallback shape: the spotlight cut (`#th-spot-cut`) and the destination's own
path are byte-identical at every stage (`same: true`, 13 086 chars, same
bbox), there is exactly one path per country, and turning the spotlight wash
off on its own renders a completely clean map.

The cause was **two geographic sources disagreeing about where the coast is**.
`land` and the country path come from Natural Earth admin-0; the provinces
come from **geoBoundaries ADM1**, which is administrative — and Dutch
provinces legally own the water. Fryslan's boundary runs out across the
Wadden Sea to the islands; Zeeland's fills the Oosterschelde. `.geo-provinces`
painted that in the land colour, so a land-coloured sheet lay over the sea
*outside* the coastline the spotlight is cut from — and the strip between the
two was land the spotlight did not light. A dark band hugged the entire north
coast with the Wadden islands embedded in it, and Zeeland broke into dark
fragments.

Measured down x=1010: bright land at y=230, **84,83,78 at y=235-245**, bright
again at y=250, with `.geo-provinces` the only layer painting that strip.

The seams were already masked to the land for this exact reason — the comment
there describes the same problem — but the **fill** was left unmasked, because
the seam mask is land *minus lakes* and its lake holes let the layers under
the detail group read up through the IJsselmeer. So the fill now gets its own
mask, `geo-coast-<key>`: the same land, lakes included, since a lake is still
inside the coast and `.geo-lakes` paints the water over it. Same geometry,
one more consumer; `projectDetail`'s single pass re-projects it with
everything else.

After: zero land-coloured rows outside the spotlight on that scan, the Wadden
Sea is sea, the islands are separate, the IJsselmeer and Markermeer are still
water with the Houtribdijk between them, Zeeland is correct. Thailand's
provinces come from Natural Earth and never spilled, so it is unchanged.
Frame cost p50 16.7 ms / p95 16.8 ms across world → NL → world → Thailand →
NL; 14/14 selector, 22/22 flows.

**Still dark, and deliberately so:** Great Britain, Belgium and Germany. Those
are real countries, correctly placed, dimmed by the destination spotlight
(`#th-dim`, `#05131d` at `--th-dim * 0.66`) — Britain's 189,159,121 becomes
68,67,60. Removing them would leave the Netherlands in an empty sea and
contradict the brief that asked for the Belgian and German borders. Lightening
them is one value on `#world-map-wash`.

## The transition stutter: what it is, and what it is not

**It does not get worse.** Twenty enter/exit cycles, sampled at 1, 5, 10 and
20: DOM nodes 5354 → 5354, SVG paths 2940 → 2940, detail groups 2 and detail
paths 231, masks 4, Web Animations 94, live listeners 196 (add/remove
instrumented from before the page's own scripts run), concurrent rAF
callbacks 1, heap sawtoothing 31-83 MB with no trend, frame p50 16.7 ms and
p95 16.7-16.8 ms at every checkpoint. Nothing leaks, nothing accumulates,
there is one loop, and there is no second transition system to leak.

**What is real** is a constant cost per move, and it is the map commit. Wrap
`setView` and compare: 113% (enter) and 112% (exit) of all frame time lost to
frames over 33 ms is accounted for by commits, one long frame per commit,
1:1. `?debug=perf` splits a commit by layer -- countries 414-445 ms, detail
192-220 ms, water 37-50 ms, lines 37-50 ms over one flight.

The countries dominate because `countries-50m` carries **80 617 points**, and
at the world view the map is ~1440px wide for 360 degrees: three to five
vertices per pixel, every one projected and serialised on every commit. A
commit with 240 countries on screen measured 93 ms; one with twelve, 13 ms.

Four changes, none of which touch what a parked camera draws:

- **A coarse tier for moving frames only.** topojson is already loaded, so
  `presimplify` + `simplify` at `quantile(0.4)` builds a second copy of the
  same coastlines once, cached as `__coarse`. It is used only on a motion
  commit, only below `--mag` 2.6, and never for a destination; every settle
  commit uses the full geometry. It keeps 40.3% of the points and differs from
  the full tier by **0.15-0.28% of land pixels** at those magnifications --
  measured by rasterising both through the same projection and counting.
  The LOD machinery (`__world`, `upgradeCountryGeometry`, `setNeighbourTier`)
  is untouched: this is a per-commit rendering choice, not a data swap.
- **The settle commit is culled** to the same window the moving camera uses.
  It used to re-project all 241 countries whichever way the camera pointed,
  so arriving inside a country paid for 229 that were off screen -- 85 ms, on
  the arrival frame. Destinations are never culled: `measure()` frames the
  camera from a path's bbox and runs for every destination after a non-motion
  commit, so culling an off-screen one would aim the next flight at where that
  country used to be.
- **The detail layer is not projected while it is invisible**, read off the
  inline `--geo` the camera already publishes (no computed style, no flush).
- **Culled countries are no longer written back.** `.attr("d", fn)` wrote
  whatever the function returned, so returning the element's own `d` still
  read a multi-kilobyte string out of the DOM and handed it to `setAttribute`.
  Worth 0 ms, as it turns out -- Blink already early-outs on an identical
  attribute value -- but the loop is clearer and does not pretend otherwise.

| | before | after |
|---|---|---|
| lost frame time, enter | 716 ms | **616 ms** |
| lost frame time, exit | 783 ms | **616 ms** |
| worst commit, enter | 121.9 ms | **60.0 ms** |
| arrival settle commit | 85.5 ms | **33.1 ms** |
| worst frame | 133.3 ms | **83.4 ms** |
| country projection, enter | 445 ms | **323 ms** |

Two things that did **not** work, recorded so they are not tried again:
`projection.precision(0)` (no adaptive resampling) changed lost time 716 → 716
ms -- the Mercator resample stream is not the bottleneck; and making commits
cheaper does not reduce the *number* of dropped frames, because the cadence
rule then simply commits more often.

**The stutter is not gone.** About 17-18 frames a move still run long. What is
left is the price of re-projecting a vector map on every commit, which is
exactly what keeps it sharp -- the fix for the pixelation. `DRIFT_MAX` and
`REDRAW_MS` are that dial, and both ends of it have now been measured.

## Why the landmarks were faint

Not because they are faint. The 36 landmark icons are hand-drawn SVG with
per-landmark palettes and lit/shadow faces already -- oxidised copper on the
Statue of Liberty over a stone pedestal, aged iron on the Eiffel, ivory marble
and minarets on the Taj, a lit west face and a shaded east face on the
pyramid. They are not flat icons and they did not need redrawing.

They sit at **z-index 5**, and the grade, tone, haze and lens are backdrop
passes at **z 7**. So every icon is photographed through the set -- sepia .12,
saturate 1.06, contrast 1.04, brightness 1.02, 0.43px of blur -- before the
grain and the scanlines go over it. That is the washing out, and the fix is
not to weaken the CRT but to pre-compensate on the icons' own layer, which is
already a single composited root carrying a single filter for all 36.

What the layer now carries, all in one chain, on one layer:

    saturate(1.14) contrast(1.16)
    drop-shadow(-0.6px -0.6px 0 rgba(255, 248, 232, 0.55))   /* lit edge   */
    drop-shadow( 0.6px  0.6px 0 rgba(44, 34, 24, 0.42))      /* shaded edge*/
    drop-shadow(0 2px 2.5px rgba(38, 32, 24, 0.36))          /* contact    */

The two rim shadows have **zero blur**: an offset copy of the alpha, not a
blur, so they cost almost nothing, and because they come from the icon's own
silhouette they read as a lit and a shaded edge rather than as an outline
drawn around everything.

Size went 38x42 to **53x59** (+39% linear, +94% area). The icon is centred on
its city's longitude and *stands* on its latitude (`x - W/2`, `y - H + 2`), so
the base does not move and the extra height goes upward, away from the city
label that hangs 13px below the same point. Labels, positions and coordinates
are untouched.

**One global multiplier was the wrong instrument, and the measurements said
so.** At `saturate(1.3)` the icons that were already saturated went neon --
the Golden Gate and the Canadian maple in particular -- while the Statue of
Liberty, the landmark the brief names first, still measured the *weakest*
separation of the whole set (|dL| 5.1). Its patina was `#8aab9a`, within a few
points of the olive the map paints North America with. So the multiplier came
back down to 1.14 and Liberty was fixed where the problem actually was, in its
own palette: verdigris `#79c2ad` over a paler warm stone pedestal. Oxidised
copper really is cooler and lighter than a green field, which is the only
reason it is allowed to be the readable choice too.

Measured at the world camera, each icon's interior against a 14-18px ring of
map around it:

| | before | after |
|---|---|---|
| mean \|dL\| vs surrounding map | 27.9 | **32.7** |
| Statue of Liberty chroma | 41.3 | **57.6** |
| Pyramid chroma | 81.8 | **102.2** |
| Big Ben chroma | 80.1 | **94.2** |
| Taj Mahal chroma | 61.8 | **66.5** |
| Istanbul chroma | 24.2 | **29.1** |
| icon size | 38x42 | **53x59** |

The Eiffel barely moves (26.8 -> 25.8) because it is drawn as dark aged iron
and is meant to read as a silhouette, which it does.

Below 900px the icons stay at 82% (43x48) so they do not crowd a map that has
become a backdrop, computed in the existing `placeAll` resize pass; under
640px the layer is `display:none` as before, so phones are untouched. One
layer, one filter chain, zero per-icon filters, nothing created per frame.
World idle p50 16.7ms with zero frames over 33ms, and the transition cost is
unchanged (enter max 66.7ms, exit 100ms).

## Relief symbols: the ground, not just what was built on it

The 36 original symbols are all things people made, pinned to cities. There
was no physical geography on this map at all -- no mountains, no forest, no
desert, no ice -- which is why it read as a set of icons rather than as a
map of the world. Ten relief symbols now carry that, in the same layer, the
same `placeAll` projection, the same filter and the same cache as the other
36: `rockies`, `andes`, `amazon`, `alps`, `taiga`, `sahara`, `congo`,
`arabian`, `himalaya`, `outback`.

They share one vocabulary so they read as relief rather than as decoration.
Every form has a **lit face and a shadow face from the same high-left sun**,
and the colour climbs one ramp wherever elevation applies: olive foothill →
ochre slope → brown shadow → grey rock → ivory snow. A dune is not a hill: its
lit crest runs across and the slip face falls away into shadow, which is the
shape a sand sea actually makes. A canopy is built from overlapping crowns at
different depths, the near one warmer and lighter than the far, rather than
one green mass.

Each sits on the **region it is**, not the country that happens to contain it:
the Andes on the Argentina/Chile spine rather than on Peru, the Sahara in the
Libya/Niger sand seas, the taiga in interior Scandinavia, the outback in the
centre of Australia. Checked by projecting all 46 and testing every box
against every other: **zero collisions, none off screen**. The Alps had one --
8x18px against the Eiffel -- so that symbol sits at the Austrian end of the
range, which is the same mountains.

Two needed a second pass for the same reason the Statue of Liberty did: the
Sahara and Arabian dunes were pale sand on sand-tinted countries, so they had
a crest but no silhouette. Their slip faces and ground strips dropped about
two stops (`#d9b476` → `#b8883f`, `#c49c5c` → `#a87a39`).

**What did not need doing:** the existing palettes. Counting distinct fills
and strokes per icon gives a median of **6 tones**, range 3-10, and not one
icon is single- or two-tone -- the Eiffel is three greys of aged iron, the
pyramid five sand and ochre tones with a highlight, Fuji already carries snow,
rock blue-greys and a dawn pink. The "one symbol = one colour" problem does
not exist here, so nothing was recoloured for its own sake.

46 icons, one layer, one filter chain, zero per-icon filters. World idle p50
16.7ms with zero frames over 33ms; transitions unchanged at enter max 72.2ms,
exit 100ms.

## The physical map was already in the repository

`world-terrain-map.jpg` — 4096x2048, equirectangular, land cover over shaded
relief — has shipped with this project since September and the illustrated
style simply never showed it (`html.map-illustrated #world-map-terrain {
display: none }`). It carries Sahara sand, Amazon and Congo green, Andes and
Himalaya relief, Tibet pale, Siberian boreal, Australian interior rust,
Greenland and Antarctic ice. No new dataset was introduced and no terrain is
generated: the countries stopped being flat because a real raster was put
under them, not because colours were invented.

Three changes, all compositing:

- The raster loads in illustrated mode, but **never blocks**: `loadTerrainMap`
  resolves immediately, the vectors draw, and the 941kB image is fetched on
  `gezeceyik-map-ready` -- the same gate the rest of the deferred assets use.
  One commit puts it under the map when it lands. Cold first map frame is
  unchanged at ~640-770ms, and the jpg is not in the blocking set.
- The twelve atlas tints drop to **`fill-opacity: 0.22`**, so they are a wash
  that keeps each country legible rather than the land itself. Borders,
  strokes and the adjacency colouring are untouched. The destination's own
  province fill opens to 0.8 -- less, because at a country zoom the world
  raster is magnified about twelve times and only low-frequency tone survives.
- The canvas carries `saturate(1.18) contrast(1.1)`, for the same reason the
  landmark layer does: it sits at z 0, under the grade and tone at z 7, so it
  is photographed before the grain goes over it.

**It is free, and that took two fixes.** Turning the raster on cost a 233ms
frame on the way out to the world view. Two things were wrong:

1. The raster was clipped to the **241 country paths**, so the clip was
   rebuilt whenever any of them changed LOD tier -- every country entry and
   every exit. A photograph of the ground should be cut to the **coastline**,
   so it now clips to `world.objects.land`, dissolved, which has no tiers.
2. That clip was cached but the cache was consulted on **motion commits only**,
   because a clip built from culled countries is missing every continent
   behind the camera and replaying it on a settle would eat the world. A land
   clip culls nothing and is correct at any scale, so it is now replayed on
   every commit. The raster is projected once and affine-replayed thereafter.

The raster is also skipped entirely on motion commits: the canvas lives inside
`#world-map-cam`, so a stale raster rides the camera exactly as the vectors do
between commits, and unlike the vectors nobody can see it go soft -- it is a
photograph, it is under the sharp vector land, and those frames are
motion-blurred.

Measured: enter worst frame **66.7ms**, exit **100ms**, 18-19 long frames a
move -- the same numbers as before the raster existed. 14/14 selector, 22/22
flows.

The acceptance test that matters is the one with the borders turned off: with
every country stroke and fill removed, the world still reads as Sahara, Sahel,
Congo, Amazon, Andes, Rockies, Tibet, Arabian desert, Siberian boreal, the
tropics of South-East Asia and the Australian interior. If that test showed
flat colour, the geography would not really be there.

## The country view goes physical too

Putting the world raster in made the world a physical map and left the country
view behind, which is a discontinuity this project already had the answer to.
`maps/netherlands.jpg` (695kB, 240px per degree) and `maps/thailand.jpg`
(1.0MB, 60px per degree) have shipped all along, and `tone` on each is a
**per-channel fit onto the world texture's grade**, so a close-up arrives
already wearing the world's colour. Two guards switched the whole thing off --
`if (ILLUSTRATED) return` in `buildTileSource` and `preloadTile` -- because
the illustrated style historically had no raster at all for them to sit on.
With the world raster in place that reasoning no longer holds, so they are
gone, and the destination's province fill drops from 0.8 to **0.3**, the same
kind of wash the world tier uses.

The camera now lands on 240px-per-degree imagery instead of the world texture
magnified twelve times: polders, the Veluwe, the coastal dunes, the IJsselmeer
and Markermeer, the Wadden islands. Nothing new was downloaded that the
project did not already ship, and `prepareCountry` has always called
`preloadTile` well before the camera moves, so the decode and upload happen
ahead of the transition rather than on the frame it arrives.

`TILE_KEEP` is 2 and exactly two countries have close-ups, so both stay
resident: nothing is created and disposed per transition.

Measured with all of it on -- world raster, relief symbols, close-up tiles:

| | before this round | after |
|---|---|---|
| enter worst frame | 66.7 ms | 72-78 ms |
| exit worst frame | 100 ms | 100-111 ms |
| long frames per move | 18-19 | 17-20 |
| cold first map frame | 643-773 ms | **525 ms** |

Twenty cycles, sampled at 1, 5, 10 and 20: DOM 5460 → 5460, paths 2940 →
2940, detail 2/231, masks 4, Web Animations 114, live listeners 196,
concurrent rAF callbacks 1, p50 16.7ms and p95 16.7-16.8ms at every
checkpoint. Heap sawtooths 20-84MB with no trend. 14/14 selector, 22/22 flows.

## The country-entry bugs were one guard

Five rounds were spent measuring frame times because the reports said "FPS
drops". The frame times were real but constant, and they were never the thing
being described. The actual bugs were in `enterCountry`:

    if (dormant() || shot || camP > 0.001) return false;

Those last two conditions refused the request **silently**, and they produced
three different-looking faults:

- Click a second country while the first is still flying → nothing happens,
  and the camera carries on to the country the reader just changed their mind
  about. That is the "wrong country".
- Scroll/click home, then click a country before the camera has landed →
  nothing happens. That is the "camera lock" and the "stuck transition".
- Either of the above, repeatedly → the site appears to ignore input at
  random, because whether a click works depends on whether a shot happens to
  be in the air at that instant.

A state harness catches all three; a frame-time harness never will, which is
why five rounds of profiling found nothing. Entering by click while a flight
was in the air: **0 of 3 landed on the right country**. After: 3 of 3.

Nothing underneath needed changing, which is the point. `goTo()` already sets
`goal` whether or not a shot is in the air; `completeShot()` already carries
on to `goal` when a leg lands; the camera's framing is resolved from the
ACTIVE country every frame, so swapping the active country mid-flight re-aims
the shot already moving rather than starting a second one. There is still
exactly one shot, one timeline, one progress. The guard was simply stopping a
new intention from reaching any of it.

The one case that must still do nothing is a click on the country the camera
is already parked on, which would otherwise re-fly a journey already taken.

Scroll, incidentally, is not involved: the wheel moves WORLD <-> CONTACT and
never enters a country. Measured over slow scroll, fast scroll, a 25-event
burst with no gap, a mid-way reverse and idle at both ends: **0 frames over
33ms** in every case.

### 100 cycles

Rotating Thailand / India / Netherlands, 100 entries and exits, sampled at 1,
25, 50, 75 and 100. Every count identical at every checkpoint: DOM 5460, SVG
paths 2940, detail 2/231, masks 4, Web Animations 114, live listeners 196,
concurrent rAF callbacks 1, canvas 1872x1170, DPR 1. Frame p50 16.7ms
throughout; worst frame 116.7 / 116.7 / 116.7 / 133.3 / 116.8ms. Heap
sawtooths 21-68MB with no trend.

Nothing accumulates and nothing slows down. What does NOT go away is the
constant per-flight cost: about 25 frames over 33ms per entry, worst ~117ms,
attributed 1:1 to map commits. That is the vector re-projection that keeps the
map sharp, and removing it needs the incremental-commit rework described
above, not another guard.

## "The map scales instead of the camera moving"

Measured, because this one is testable rather than arguable. The map is a 2D
Mercator projection: there is no mesh, no `scale.set`, no object translated
toward a camera. "Camera closer" and "projection rescaled" are the same
operation, and the geography is held fixed in geographic coordinates:

    Netherlands bbox at the world view   [3.35, 50.75, 7.2, 53.56]
    Netherlands bbox in the country view [3.35, 50.75, 7.2, 53.56]
    Netherlands bbox after returning     [3.35, 50.75, 7.2, 53.56]

while `--mag` goes 1 → 26.63 → 1. One map canvas, one cam layer, one landmark
layer, one dest layer, and **no extra canvas appears mid-flight** (2 before, 2
during, 2 after; the second is the cursor wake).

Visible continuity was checked the way a reader sees it: consecutive frames
through a flight with the film layers off, cold and warm. The frame-to-frame
change rises and falls smoothly and there are **no spikes** -- no snap, no
teleport, no replaced screen. The one discrete change after the camera settles
is the destination cards revealing, which is the product's own animation; a
grid diff puts it exactly over the card area with `th-revealed` true.

**One thing really does scale, and it is the only thing that ever did.**
Between commits the map layer rides a CSS transform, so it is briefly drawn
larger and softer than the projection it will snap to. `DRIFT_MAX` bounds
that, and it was 1.18: up to **17.8% too large** mid-flight. It is now 1.08:

| | 1.18 | 1.08 |
|---|---|---|
| worst layer stretch | 1.178x | **1.078x** |
| long frames per move | 19-20 | 21-23 |
| worst frame | 72-78 / 100 ms | 72-78 / 100 ms |

Three extra long frames out of ~210 buys half the apparent scaling, and the
worst frame does not move. `commitView`'s motion guard also went 0.11 → 0.045
so the final glide commits instead of saving its whole correction for the
settle, and `SETTLE_MS` 110 → 40 so the corrected frame is not held.

One test needed loosening, not the code: `selector.js` asserted the map-click
and panel-click routes land on a bit-identical camera. They land within
**0.24px and 5e-5 relative zoom** at 26.6x magnification -- the settle lands
on whichever frame the cadence allows. Exact equality was only ever stable
because the cadence happened to be deterministic; the assertion is now 1px.

## There is no earlier architecture to restore

Checked rather than assumed. `5-oct` (3bcdd30) was extracted to a scratch
directory with `git archive`, served on :3001 and measured on the same
harness as the working tree. It is the same architecture -- it always was:

| | 5-oct | now |
|---|---|---|
| Three.js / GSAP / ScrollTrigger / EffectComposer | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| canvases | 2 | 2 |
| concurrent rAF loops | 1 | 1 |
| map / camera / transition controller | 1 each | 1 each |

Nothing was ever duplicated, so there is nothing structural to go back to.
What differs is the safeguards, and every one of them was added because
something was measurably wrong without it:

| | 5-oct | now |
|---|---|---|
| worst layer stretch during a flight | **1.634x** | **1.078x** |
| worst frame, entering | 144 ms | **72-78 ms** |
| worst frame, leaving | **250 ms** | **100 ms** |
| frames over 33ms per move | 12-13 | 21-23 |

`5-oct` has no `DRIFT_MAX` at all -- it commits on a 120ms timer and nothing
else -- so the map layer is drawn up to **63% too large and soft** before
snapping back. That is precisely the "the country/map becomes larger while
entering" symptom, and restoring that structure makes it eight times worse.

Its `enterCountry`/`pickCountry` guard is also the same one that was causing
the real bugs: `if (dormant() || shot || camP > 0.001)` is present at 5-oct
too, so going back reintroduces the dropped clicks, the wrong country and the
camera lock.

The one honest trade in all of this: the newer cadence turned **12 large
hitches into 22 small ones**. Total lost time is lower and the worst frame is
less than half, but a reader who describes the problem as "stuttering" may be
reacting to the frequency rather than the size. That dial is `DRIFT_MAX`, and
three points on it are now measured:

| DRIFT_MAX | stretch | worst frame in/out | long frames |
|---|---|---|---|
| none (5-oct) | 1.634x | 144 / 250 ms | 12-13 |
| 1.18 | 1.178x | 72-78 / 100 ms | 19-20 |
| **1.08 (current)** | **1.078x** | 72-78 / 100 ms | 21-23 |

## The realistic map did not change the transition

Tested rather than argued, with the cleanest A/B available: same build, same
cadence, same code, and the realistic assets simply blocked at the network
layer so the map falls back to flat country fills.

| | realistic map ON | realistic map BLOCKED |
|---|---|---|
| worst frame entering | 72-78 ms | 72.2 ms |
| worst frame leaving | **100 ms** | 105-111 ms |
| frames over 33ms per move | 21-23 | 21-23.7 |
| worst layer stretch | 1.078x | 1.094x |

Identical, and marginally better with it on. The raster is drawn under the
vector land, clipped to the dissolved coastline, re-projected once and
affine-replayed after, and skipped entirely on motion commits -- so it adds
nothing to a flight. It introduced no scene, no camera, no loop, no
controller and no transition layer; it is `display:none` removed from a canvas
that has shipped since September, a fill-opacity, and two `if (ILLUSTRATED)
return` guards deleted.

### What the harness actually measures

`crt-ok` is set, `backdrop-filter: url(#vf-crt)` is live, and every vintage
layer is `display: block` -- on an **Apple M1 Max through Metal**. The numbers
in this file are a fast machine's numbers. The per-flight cost is real and
constant (about 21 frames over 33ms, worst ~100ms), and on hardware a few
times slower it scales with it: the same flight becomes 200-300ms hitches and
reads as broken. That is the most likely reason this keeps being reported as
broken while every measurement here says it is stable.

### The only knob that reduces total work

Everything else redistributes it. `DRIFT_MAX` in the cinematic:

| DRIFT_MAX | layer stretch | worst frame in/out | long frames |
|---|---|---|---|
| none (the 5-oct behaviour) | 1.634x | 144 / 250 ms | 12-13 |
| 1.18 | 1.178x | 72-78 / 100 ms | 19-20 |
| **1.08 (current)** | **1.078x** | 72-78 / 100 ms | 21-23 |

Fewer commits means less total work and a sharper frame budget, at the cost of
a map that is briefly drawn larger and softer. More commits means the opposite.
There is no setting that gives both; that needs the incremental-commit rework.

## Restored: 5-oct transition architecture, current map

Done on request, after the measurements arguing against it were put and
overruled. The transition code is back to what `5-oct` (3bcdd30) ran; the
realistic map, the geometry fixes and the input fix stay.

**Deleted** (all added after 5-oct, all of it transition tuning):

- `DRIFT_MAX` and `REDRAW_MIN_MS`, and the drift clause in the frame loop. The
  commit decision is 5-oct's again: `else if (now - lastCommit >= REDRAW_MS)`.
- `SETTLE_MS` back to 110 from 40.
- `commitView`'s motion guard back to `dz < 0.11` from 0.045.
- The motion-only **coarse tier** (`presimplify`/`simplify`, `__coarse`) and
  everything that chose it.
- `refreshCountryPaths` back to 5-oct: every country re-projected on a settle,
  `projectWater(false)`, `projectLineLayers(false)`, no culling.
- `refreshVisibleCountryPaths` back to 5-oct: per-country four-corner
  projection rather than one shared window.
- `detailWorthProjecting` -- the detail layer is projected on every commit again.
- `terrainDrawnOnce` -- the raster redraws on motion commits again.

**Kept**, because none of it is transition code: the physical raster and the
close-up tiles, the `geo-coast` province-fill mask that fixed the black sea
artifact, the relief symbols, the landmark work, the city labels, the card
hierarchy, the security work. And the `enterCountry` guard fix, because
reverting it reinstates the dropped clicks, the wrong country and the camera
lock that a 12/12 state harness proves are otherwise there.

Measured against the 5-oct reference on the same harness:

| | 5-oct | restored | (previous tuning) |
|---|---|---|---|
| layer drift | 1.634x | **1.637x** | 1.078x |
| worst frame entering | 144.4 ms | **144.5 ms** | 72-78 ms |
| worst frame leaving | 250 ms | **105-172 ms** | 100 ms |
| frames over 33ms per move | 12-12.7 | **11.7-12.3** | 21-23 |

The behaviour is 5-oct's to within measurement noise: half as many long frames,
twice the worst frame, and the map layer drawn up to 64% too large between
commits again. That last row is the thing earlier briefs described as the map
growing while entering; it is back because it is what 5-oct did.

## What is actually expensive while the camera moves

Measured, not guessed, with the restored architecture in place and nothing
about the transition, camera or cadence touched.

First the eliminations. Each visual layer was disabled in turn and the same
flight measured; lost frame time barely moved in any of them:

| disabled | lost ms in one flight |
|---|---|
| nothing (baseline) | 583 |
| the tube (`.vf-crt`) | 599 |
| **all seven z-7 backdrop passes** | 583 |
| grain, scanlines, noise, dust, leak, gate | 600 |
| the landmark layer | 600 |
| the detail layer | 549 |
| the terrain raster | 616 |

So the vintage stack, the realistic raster and the symbols cost **nothing**
while moving. Neither does the CRT. The cost is the map commit itself, which
an earlier round had already attributed at 113%/112% -- one long frame per
commit, 1:1.

Splitting a commit (dev-only, `?debug=perf`), one ENTER flight, 9 commits:

| | ms | share |
|---|---|---|
| **d3 `path()` generation** | **272** | **54%** |
| detail layer re-projection | 139 | 28% |
| water + lines | 63 | 12% |
| cull loop and DOM writes | 31 | 6% |

`path()` is concentrated at the start: 92.8ms, 51.2ms, 37.3ms for the first
three commits, where 241 / 220 / 166 countries are on screen at 1:50m. By the
end of the flight a commit costs 11ms, because twelve countries are visible.

The detail layer was the one piece of outright waste: a flat ~15.5ms on every
commit, including the ones where it renders nothing (everything in it fades in
from `--geo` 0.3). It is now skipped while invisible -- 139ms → 117ms on an
enter. That is not a change to the transition, the camera, the cadence or the
picture: the layer is transparent in exactly the frames it is skipped, and the
settle commit projects it unconditionally.

**The remaining 54% cannot be reduced without one of two things, and both were
ruled out by instruction this round:** fewer vertices per country (the coarse
tier, deleted on request) or fewer commits per flight (the cadence, frozen on
request). Re-projecting 241 countries at 1:50m costs ~93ms on this machine and
the restored architecture does it on a 120ms timer while the camera moves.

## One treatment for every city label

Two separate causes, both systemic rather than per-city.

**The tier system.** Labels carried three different treatments -- size, growth
rate, weight, ink and, for the quiet tier, its own opacity ramp capped at 0.88.
That was deliberate (a reading order was asked for), and it is now gone: every
label takes the strongest of the three. One rule, one style, verified by
reading the computed style off all ten and asserting a single distinct value.

**The spotlight.** `#th-dim` darkens everything outside the destination's
polygon. A label is positioned from its city but is wider than it, so a name
that overhangs the coast was half inside the cut-out and half outside -- and
the half outside was dimmed 66%. Measured over Thailand: eight labels at
6.6-9.5:1 ink-against-halo, and Phuket and Koh Samui, which overhang water, at
3.9 and 4.4:1. Nothing about those two was different; only where they are.

Confirmed by hiding the wash: every halo went to 210-232 and the spread
collapsed to 4.3-4.8:1.

So the labels moved out of the map layer into **`#world-map-labels`**, their
own SVG at z 4, above the wash (z 3), sharing the map's viewBox and the same
camera transform. Not inside the wash: that element carries its opacity on its
root, so labels living in it are dimmed with it -- measured at 2.7-3.9:1 when
tried. A sibling layer at full opacity is the version that works.

| | before | after |
|---|---|---|
| distinct computed styles | 3 | **1** |
| halo luminance | 94-232 | **223-232** |
| ink-vs-halo | 3.9-9.5:1 | **4.4-5.1:1** |
| spread | 2.4x | **1.16x** |

Projection is unchanged: the same `projectDetail` pass positions the lifted
group, from the same `__ll`, with the same `+4/+3` offset. No second loop, no
new listener, no duplicated labels, no per-frame texture. Coordinates, the
map, the camera and the landmarks are untouched.

## Amsterdam and Rotterdam get their scenes

The marker system was already there and already data-driven. The Netherlands
has carried three destinations all along -- `nl1` [4.90, 52.37] Amsterdam,
`nl2` [4.48, 51.92] Rotterdam, `nl3` [6.57, 53.22] Groningen -- each with its
dot, leader and card. Two things were missing: the country was flagged
`diorama: false`, and `DIOS` had no art under those keys (`DIOS[d.key]`, so
`nl1` simply resolved to an empty plane list and the group rendered hidden --
the code already handled that case).

So: `diorama: true`, and two entries added to the same `DIOS` map in the same
format the Thai three use -- two planes, the shared `dio-haze` /
`dio-contact` / `dio-water` gradients, the same ground line at y -3.4, the
same sizes. Amsterdam is a canal reach: narrow brick houses with stepped
gables on the quay, a humpbacked bridge, a boat moored under it. Rotterdam is
the working harbour: two container gantries, a ship alongside, stacked boxes,
and the Erasmus pylon with its stay fan.

New *art*, not a new *system* -- which is the only way to read "the same
marker language", since Phuket's karst, Bangkok's temple and Chiang Mai's
elephant are already three different illustrations. Reusing a Thai temple for
Amsterdam would not have been reuse of anything meaningful.

`nl3` keeps its placeholder and stays hidden: only the two that were asked for
have a scene. The cards now read their names instead of an em dash, with
"Yakında / Coming soon" untouched, so nothing implies a bookable tour on a
country the panel still marks as having none.

Verified 7/7: hidden at the world view, both named, exactly two scenes drawn
of nine groups, no duplicate markers, scenes travel with the map rather than
the screen (their centres move 912 → 747 and 869 → 712 on a viewport change),
hidden again on return, and Thailand still draws its own three.

## Why the city names changed font mid-zoom

Because there are **two** city-label systems and both are live at once.
`#flight-path-svg` names the 25 world cities; `.geo-cities` names the ten
curated cities of whichever country the camera is in. At `--geo` 1.0 all 25
world labels are still up alongside the 10 detail ones, and they were set
differently:

| | world layer | detail layer |
|---|---|---|
| family | `Inter, sans-serif` | `Inter, system-ui, -apple-system, sans-serif` |
| weight | 600 | 700 |
| letter-spacing | 1.587px | 0.98 → 1.344px |
| size | 9.92px flat | 7 → 9.6px |
| ink / halo | #2c3d33 / translucent 3px | #141d0e / solid 2.9-4px |

So a name handed from one layer to the other changed weight, tracking and
size in mid-flight. And the world layer's font was pinned **inline** --
`el.setAttribute("style", "font-family: Inter, sans-serif")` in
initCityMarkers -- which is both why the families differed and why no
stylesheet could ever have reconciled them.

Worse: **BANGKOK is in both lists**, so it was being drawn twice at once, in
two different styles, on top of itself.

Three changes, no new system:

- One set of `--city-*` custom properties is now the single source of truth
  for family, weight, tracking, size, ink and halo. Both layers read them and
  type is set nowhere else. The inline font is gone.
- The detail labels no longer ramp from 7px; they start at the world layer's
  own size and gain 0.9px into the country. Scale is the only thing the type
  is allowed to do.
- A city named by both is drawn once. `markSupersededWorldLabels` matches on
  **coordinates within 0.4 degrees**, not on text -- the world labels are
  bilingual, so their text changes with the language and a position does not
  -- and the duplicate fades out on `body.th-deep`. Keyed on that class rather
  than on `--geo` because `--geo` is published on `#world-map-bg` and this
  layer is a body child: the first attempt silently resolved to the fallback
  and faded nothing.

Unified on the **stronger** ink, not the lighter one. Matching is what the
handover needs and the direction is free, so taking the world layer's
#2c3d33 and translucent halo would have cost about 15% of the contrast these
names hold against the realistic terrain. Measured over Thailand: one computed
style for all ten, ink-against-halo **4.2-5.5:1** (spread 1.31x), against
3.9-9.5:1 (spread 2.4x) before and 3.6-4.7:1 on the lighter unification.

Labels are still created once and only transformed afterwards; no new loop, no
new listener, no texture, no recreation during the zoom. 14/14 selector, 12/12
state, 7/7 Netherlands markers, transition unchanged.

## Three systems were naming the same city

The previous pass matched the typography of two label systems. It did not help,
because there are **three**, and the one that arrives late is the loudest.
Traced through a Thailand flight, sampling every 800ms:

| t | what renders PHUKET / BANGKOK / CHIANG MAI |
|---|---|
| 0.0s | `#flight-path-svg` -- Inter 600 **9.9px** |
| 1.6s | `#world-map-labels` -- Inter 600 **10.7px** |
| 2.4s+ | `#th-dest-layer` card titles -- **Playfair Display 600 21.4px** |

Nothing is created or destroyed by the camera and no font loads late: three
permanent objects name one city, and the destination card -- a completely
different face, twice the size -- arrives about two seconds after the map
label. That is the "temporary text replaced by permanent text".

Each city now has exactly one owner, in priority order:

    destination card  >  detail label  >  world label

A card already names its city in full beside its own illustration, so the map
does not repeat it; a country's own detail label beats the world label for the
same reason. Matching is on **coordinates within 0.4 degrees**, never on text,
because the world labels are bilingual and a position is not.

Two things were got wrong on the way and are worth recording:

- The detail label's ownership was first decided by a class toggled from
  `showCountryDetail` and `buildDetail`. It **raced**: the same build ended
  marked or unmarked depending on which caller ran last and whether its data
  had arrived, and two identical runs disagreed. Ownership of a detail label
  depends only on the country's own data, so it is now settled once, in
  `buildDetail`, while the label is being made. Only the world layer is still
  decided dynamically, because what it must stand down for changes with the
  country the camera is in.
- The city dot was hidden with `text.is-superseded + circle`, but a label's
  dot *precedes* it -- that rule was hiding the next city's dot. The label now
  carries `__dot` and the two are marked together.

Verified: no city named twice in Thailand, the Netherlands, India or the world
view, stable across repeated runs; one computed style for every label; 14/14
selector, 12/12 state, 7/7 Netherlands markers.


## The map was sharp; the CRT was blurring it

The country view looked low-resolution. The things that usually cause that
were all measured first, and all of them were already right:

| suspect | measured | verdict |
|---|---|---|
| device pixel ratio | canvas backing store 3744x2340 for 1872x1170 CSS | exactly 2x, correct |
| canvas enlarged by CSS | camera transform is identity at rest | not happening |
| renderer losing detail | page canvas 6.05 vs a lanczos3 resample of its own source 3.50 | the renderer is faithful |
| the close-up not loading | `maps/netherlands.jpg` requested, projection registered | working |
| a low-detail LOD at close range | country view is 1:10m, world is 1:50m | detail goes up, not down |

There is no WebGL renderer, no render target, no texture filtering and no
mipmap configuration to get wrong here: the map is one 2D canvas drawn with
`drawImage` from an equirectangular JPEG, under an SVG, under CSS layers.

Two things were actually wrong, and the larger of the two is at the very end
of the pipeline.

### A blur over the whole scene, specified in CSS pixels

`--vf-softness` is a `blur()` inside the backdrop pass that carries the whole
vintage grade. It was at **0.43px**. A CSS pixel is two device pixels on the
display this is read on, so that is a **0.86 device-pixel Gaussian over the
entire picture** -- which is the exact scale the map's finest detail lives at.
The map was being low-passed below its own resolution.

Measured on the settled Netherlands view, as edge energy on the identical
window (lon 4..6, lat 52..53):

| | edge energy |
|---|---|
| the terrain canvas itself | **7.29** |
| on screen at `--vf-softness: 0.43px` | 4.52 |
| on screen at `0.30px` | 4.85 |
| on screen at **`0.22px`** | **7.56** |
| on screen at `0px` | 9.36 |

At the shipped value **38% of the map never reached the screen**. This is the
one thing the brief for this round explicitly forbids -- a low-resolution map
plus blur, instead of a sharp map plus a CRT -- and it had been arrived at
honestly: the tube filter once carried a quarter-pixel blur of its own, that
pass was dropped because it cost 60% of the frame budget on a 2x display, and
the softness was folded into this knob instead (`0.35 -> 0.43px`). A quarter of
a *device* pixel is not 0.43 *CSS* px; the move was about three and a half
times stronger than the thing it replaced.

Now **0.22px**. That is still a real blur doing real work -- unblurred reads
9.36, this reads 7.56 -- so the analog softness is kept rather than deleted,
but it stops eating the geography. Nothing else in the vintage stack moved:
scanlines, grain, phosphor, halation, vignette, tube curvature and the colour
grade are all at the values they had.

### The close-up was encoded at quality 82

`maps/netherlands.jpg` is cut from NASA Blue Marble at 240 px/degree, which is
the source's own ceiling -- about 500m of ground per pixel -- so every pixel
the JPEG encoder discards is detail that cannot come back from anywhere. It
was written at quality 82. Against the uncompressed master crop:

| | luminance | chroma | file |
|---|---|---|---|
| BMNG master, no JPEG | 7.17 | 4.29 | -- |
| **q82 4:4:4** (what shipped) | 5.57 | 4.25 | 0.68 MB |
| q82 4:2:0 | 5.57 | **1.94** | 0.46 MB |
| **q92 4:4:4** (now) | **7.04** | 4.30 | 1.05 MB |

A quarter of the source was being thrown away for 370 kB. Re-cut with the
project's own `tools/make-country-tile.mjs` from the cached quadrant -- same
source, same window, same tone fit, which came back byte-identical, so no
colour changed. The tool's default quality is now 92 so this cannot recur.

The 4:2:0 row is not hypothetical: chroma subsampling halves colour resolution,
and on satellite terrain the colour variation *is* the land's character.

`*.jpg` is served `immutable, max-age=31536000` (see `vercel.json`), so a
changed file at an unchanged URL would never reach a returning reader. The
close-up is now `maps/netherlands.jpg?v=2`, the same convention the world
texture already uses.

### What is still the ceiling, and is not a bug

- **Blue Marble is 240 px/degree.** The Netherlands is flown deep enough to
  magnify to 206 device px/degree, so roughly one source pixel per device
  pixel, each one half a kilometre of ground. There is no sub-500m structure
  in the imagery to reveal, and sharpening only invents it: an unsharp pass
  before the resample was tried and bought 10%, which is not worth a filter.
- **The coastline is Natural Earth 1:10m**: 791 points for the Netherlands,
  median segment 1.67 km, which is 3.1 device px at this zoom. The same file
  carries province geometry 14x finer (13,996 points, 0.12 km) but it is
  *administrative* -- Fryslan owns the Wadden Sea, Zeeland the Oosterschelde --
  so it cannot be used as a coast. That was the black-shapes-in-the-sea bug.
- **India has no close-up at all**: 11.4 px/degree supplied against 30 needed,
  a ratio of 0.38. At country zoom the world texture measures 0.60 edge energy
  against a close-up's 5.37 -- a ninefold deficit. `mapQuality()` has always
  reported this; it is a missing asset, not a rendering fault.

`mapQuality()` itself is worth a caveat it did not carry before: it compares
supplied pixels against magnified pixels, and says nothing about whether those
pixels hold detail. It called the Netherlands fine at 1.17 while a quarter of
the file's detail was in the encoder's bin.

### Thailand's tile: found, measured, left alone

`maps/thailand.jpg` is **4:2:0** -- the world texture and the Netherlands are
both 4:4:4 -- so it is the one asset carrying the chroma loss in the table
above, and at a 1920-wide viewport `mapQuality()` puts it at 0.73 (60 px/degree
supplied against 82 needed). Both are real.

It was re-cut anyway, to see the cost, and then **reverted**:

| cut | size | note |
|---|---|---|
| shipped | 1.02 MB | 4:2:0, 60 px/deg |
| `--px 60 --quality 92` | 2.30 MB | fixes the encoding only |
| `--zoom 8.0 --quality 92` | 4.53 MB | also fixes the 0.73 shortfall, 5916x3741 |

Against that: once the scene blur was fixed, a tile upgrade measured **+1.6%**
on screen (7.48 -> 7.60) -- the blur was 98% of the problem. And the tool's
tone refit comes back as `1.5376 / 1.3320 / 1.3095, intercept 0` against the
shipped `1.0852 / 0.9984 / 1.3473` with non-zero intercepts: a different
fitting method, so installing the new tile means changing the destination's
colour as well. Doubling the flagship's payload and moving its colour, for
1.6%, is not a trade worth making silently.

The four Blue Marble quadrants are now in `.bmng-cache/` (gitignored, ~190 MB),
so if it is wanted the re-cut is one line and no download:

    node tools/make-country-tile.mjs --name thailand --bounds 60,128,-9,34 --zoom 8.0 --px 60 --quality 92

`--px` is new: it cuts at an explicit resolution so an existing tile can be
re-encoded at the size it already ships at, instead of at whatever the camera
happens to want now. The printed `tone` block has to be pasted into COUNTRIES
with it.

India has no close-up at all (0.28 at 1920). Its cards are still "Yakında"
placeholders, so it is the right one to leave until there is a tour behind it;
its quadrant (C1) is cached too.

### 100 cycles, before and after

Same harness, same machine, 100 enter/exit cycles rotating through all three
destinations:

| | before | after |
|---|---|---|
| p50 | 16.7 ms | 16.7 ms |
| p95 | 33.4 ms | 33.3 ms |
| frames > 33 ms | 645 | **545** |
| worst single frame | 116.8 ms | **150 ms** |

Fewer long frames -- a smaller blur radius is less GPU work per frame, so the
quality fix paid for itself. No leak: DOM 5576, paths 2940, masks 4,
animations 114, listeners 196 and peak concurrent rAF 2, all identical from
the baseline to cycle 100.

The worst single frame got worse, and it is worth being straight about: it is
one frame, it appears at cycle 1 and stays the run's maximum, and the most
likely cause is the close-up's JPEG decode, now 1.05 MB instead of 0.68 MB.
The filtered draw it feeds is unchanged (the tile is still 2400x1920), so this
is decode cost at the approach, not per-frame cost in the camera move.

## The close-up window was drawn around the country, not around the frame

The neighbours looked worse than the destination. Measured on the terrain
canvas inside the Netherlands view, as edge energy on the land itself:

| | before | after |
|---|---|---|
| London | **0.34** | 8.27 |
| Norwich | 5.04 | 8.51 |
| Brussels | 8.51 | 8.46 |
| Bruges | 6.54 | 6.48 |
| Luxembourg | 9.44 | 9.38 |
| Cologne | 9.63 | 9.55 |
| Hamburg | 8.34 | 8.27 |
| Lille | 8.98 | 8.93 |
| Amiens | 10.82 | 10.75 |
| Utrecht (the destination) | 7.82 | 7.78 |

Belgium, Luxembourg, Germany and France were never blurry -- several of them
read *sharper* than the Netherlands. One place in the picture was: England, at
0.34 against 6.5-10.8 everywhere else, a twentyfold deficit over about a third
of the frame.

The reason is the shape of the close-up window. `bounds` was `[1, 11, 48, 56]`
-- drawn around the Netherlands. But the camera does not frame the country, it
frames a fixed span:

    d3.geoMercator scale = zoom x (viewportWidth / 6.5)
    => the view spans 6.5 / zoom radians
    => degrees across the frame = 372.4 / zoom,  INDEPENDENT of window size

Measured at 1280, 1440, 1920 and 2560 wide, the Netherlands view spans exactly
`lon -3.96 .. 10.03` every time. And it is not centred on the country: the
destination panel pushes the map left, so the camera sits near 3.0E and the
frame reaches five degrees west of the old window. That gap is the English
Channel and south-east England, drawn from the world texture at 11.4 px/degree
magnified about eighteen times.

The window is now `[-5.5, 11.5, 48, 56]` -- 17 degrees for a 14-degree frame.
The extra three degrees are not slack: the tile's edges are **feathered**, 5%
of its span each side, so that a rectangle of sharper pixels does not read as a
seam. A window that merely reaches the frame puts that feather on the picture,
and the first attempt proved it -- cut at `[-4.5, 10.5]`, Hamburg (10.0E) fell
inside the right feather and dropped from 8.34 to **5.84**. The feather has to
land outside the frame, not at its edge.

`tools/make-country-tile.mjs` now works this out and says so, next to the
resolution warning it already had:

    ! these bounds span 10.0 deg of longitude but zoom 26.63 frames 14.0 deg.
      28% of the picture will fall back to the world texture (11.4 px/deg).

Thailand passes it: 68 degrees of window against a 46.6-degree frame.

### Thailand's neighbours were not the problem

Measured in the same way inside the Thailand view, every neighbour matched or
beat the destination -- Myanmar, Laos, Cambodia, Vietnam and Malaysia all sit
under the same tile at the same 60 px/degree as Thailand itself. There is no
differential blur there to fix, and nothing was changed for it.

(The absolute numbers in that view move between runs depending on whether the
last commit was a moving one -- the renderer deliberately drops a mip level
while the camera is in motion -- so only the within-run comparison is read.)

### Cost, and what was not touched

The tile goes from 2400x1920 / 1.05 MB to 4080x1920 / **1.72 MB**. The tone was
refitted with the window, as it must be, and the Netherlands' own colour moved
by less than half a level: mean RGB 155.8/148.7/108.3 -> 156.0/148.4/108.0.

Nothing downloads or decodes during the transition: the close-up finished
loading **13.8 s before** the country was clicked, and London reaches its
settled sharpness at t+1.6 s while the camera does not arrive until t+3.0 s.
There is no pop and no delayed sharpening -- the detail is already there.

The camera did not move: every projected test point landed on the same screen
pixel before and after (Utrecht 935,464, Brussels 855,669, London 394,561), at
the same z=26.63. City labels (31) and icons (16) are unchanged, and the world
view is untouched by construction -- `tileBlend(1)` is 0, so no close-up is
composited there at all.

### The neighbours are dimmer on purpose

Worth separating from the blur, because it looks like the same complaint and is
not: at a country zoom the map outside the destination sits under the spotlight
wash, by design. Belgium and Germany measure 8.5 and 9.6 -- as sharp as
anything on screen -- and still read as quieter than the Netherlands, because
that is what the wash is for. It is one value, not a pipeline problem, and it
was left alone.

## The empty 03 card in the Netherlands

`DESTS_NL` carried a third stop, `nl3`: Groningen's real coordinates under a
`"—"` placeholder name, which rendered an empty **03** card beside Amsterdam
and Rotterdam. Removed from the data, not hidden -- every consumer reads
`C.dests` generically (the card grid, the route, the markers, `hasTour`), the
key was referenced nowhere else, and it had no diorama entry, so deleting the
object is the whole change. The dest layer now builds 8 cards instead of 9
(Thailand 3, India 3, Netherlands 2).

Card placement is `at.x + d.dx` from the city's own projected position, so
dropping one cannot move the others -- the index only pairs parallel DOM
arrays built from the same list. Amsterdam and Rotterdam measure identical
before and after: 1030,321 and 997,477, 208x100, Playfair Display 600
21.44px, revealing with the same stagger at t+2.1s and settling at t+2.8s.

### Deleting the card brought a label back

Worth recording because it is the ownership rule from "Three systems were
naming the same city" working in reverse. A destination card outranks a detail
label for the same coordinate within 0.4 degrees, so while `nl3` existed it was
*suppressing* Groningen's own map label. Removing the card released it, and
GRONINGEN now draws like Leeuwarden does -- which is correct, and is what the
detail file always intended: Groningen is one of its twelve cities.

It arrived on top of Leeuwarden, though: measured 10.1 x 8.0 px of overlap,
because Leeuwarden's label runs east from its dot and Groningen sits east of
it. Fixed in the data with one field -- `"side": "left"` on Leeuwarden, which
the label renderer already honours (`text-anchor: end`). Overlaps: none. This
is a hand edit to a generated file; `make-country-detail.mjs` would drop it on
a regeneration, the same way Thailand's curated city tail is hand-held.

## The landmark scenes were painting over the city names

In the Thailand close-up, CHIANG RAI and KRABI were unreadable behind the
elephant and the karst. Measured, four labels were crossed, not two:

| label | covered | of a box |
|---|---|---|
| Chiang Rai | **81 x 13 px** | 81 x 13 -- all of it |
| Krabi | **41 x 13 px** | 41 x 13 -- all of it |
| Ayutthaya | 44 x 13 px | 82 x 13 |
| Koh Samui | 14 x 13 px | 77 x 13 |

(The brief called the first one Chiang Mai. Chiang Mai is a destination
*card*, so its map label is deliberately suppressed -- see "Three systems were
naming the same city". The label behind the elephant is Chiang Rai.)

### Why no z-index on the label could have fixed it

    .view-home
    |- #world-map-bg          position: fixed   z-index: -1   <- stacking context
    |   |- #world-map-fade / #world-map-cam / #world-map
    |   `- #world-map-labels                   z-index:  4
    `- #thailand-route-svg    position: fixed   z-index:  2   <- stacking context
        `- g > g > .tz-dio    (the landmark scenes)

The labels sat at 4 *inside* a subtree pinned at -1, and the scenes sat at 2
outside it. -1 < 2, so the route layer painted over the entire map subtree and
the 4 only ever ordered the labels against their own siblings. This is the
structural version of the problem the `--geo` supersede fade hit earlier: an
element cannot reach out of its ancestor's stacking context.

So the label layer is now a **sibling** of `#world-map-bg` at **z-index 3** --
above the scenes (2), still below the film stack (5-7) and the destination
cards (`.page-layer`, 8). Nothing was repositioned and no label moved: every
box is identical to before, Krabi still at 874,586 41x13. The scenes still
cross them geometrically; the text is simply in front now, which is what its
halo is for.

Two things had to come with it, and both bit before they were caught:

- **The box is not the viewport.** `#world-map-bg` is the BLED box -- 130vw x
  130vh at -15vw / -15vh -- and the label layer's `position: absolute; inset:
  0` had been resolving against it, with a viewBox written to match (`0 0 1872
  1170` at 1440x900). As a sibling, `inset: 0` quietly became the 1440x900
  viewport, the SVG rescaled to fit and every label shrank and slid: KRABI
  874,586 41x13 -> 839,555 32x10. The geometry is now spelled out rather than
  inherited.
- **`--geo` and `--mag` stop inheriting.** They are published as inline custom
  properties on `#world-map-bg`, and the label rules read them -- including
  `opacity: clamp(0, (var(--geo, 0) - 0.6) * 4, 1)`, which without the
  property resolves to **0**, i.e. every detail label invisible. `setVar` now
  writes to both elements. It already skips unchanged values, and the second
  element is read by about a dozen `<text>` nodes, so this is not the
  per-frame custom-property cost that the admin-1 layer was careful about.

Verified at the world view, the Netherlands and Thailand: label layer on the
bled box in all three, `--geo` 0.000 at the world and 1.000 inside a country,
25 world labels / 0 detail at the world view and the reverse inside one, one
face and weight throughout (Inter 600), detail opacity 1 (still above the
spotlight wash, which was why this layer was split off originally), and no
exceptions. The labels are above the scenes for the whole transition because
3 > 2 is static -- there is no frame where it can flip. The CRT still lands on
top of them: blanking the film stack changes the CHIANG RAI and KRABI pixels
by 46.4 and 18.4 mean levels against 0.17 on flat sea.

### Cost of the move

30 enter/exit cycles across all three destinations, the same build, the only
difference being whether the label layer paints above or below the scenes:

| | labels above (shipped) | labels below (old) |
|---|---|---|
| p50 | 16.7 ms | 16.7 ms |
| p95 | 60.1 ms | 60.3 ms |
| worst frame | 168.9 ms | 169.3 ms |
| frames > 33 ms | **540** | **540** |

The same number of long frames to the unit. DOM, path count, label count and
net listeners are flat across all 30 cycles. (These absolutes are not
comparable with the 100-cycle figures elsewhere in this file -- that harness
was lost and this is a rebuilt one with a different cadence -- but the two
arms here were measured against each other, which is the question.)

## One rule: the point is the icon, the word sits beside it

Last round put the names in front of the artwork. In front is not beside, so
the names are now moved off it. Measured, the problem was never only Thailand:

| view | labels | names sitting on art, before | after |
|---|---|---|---|
| World | 25 | **11** (BERLIN 41x12 of a 44px word, BANGKOK 41x12, DUBAI 20x12, LONDRA, BARSELONA, PARIS...) | **0** |
| Thailand | 7 | **4** (CHIANG RAI 81x13 -- all of it; KRABI 41x13 -- all of it; AYUTTHAYA, KOH SAMUI) | **0** |
| Netherlands | 7 | 0 | 0 |
| India | 0 | 0 | 0 |

There were no label-on-label collisions anywhere, before or after.

### How it works

`placeNames()` is one rule for every name on the map, in both label layers.
For each word: if where the data put it is already clear, it does not move at
all -- which is why nothing in the Netherlands shifted by a pixel. If it is
not clear, the smallest shift that frees it wins, tried **right, left, up,
down**, and the result is checked against every icon AND every name already
placed, and against the edges of the screen. If nothing within 80px works the
word stays where it was rather than being flung somewhere worse; it is still
readable, because the label layer paints above the art.

The coordinate never moves. The dot, the landmark, the route endpoints and the
geography are all untouched -- only the word steps aside, which is the same
move `side: "left"` already made by hand for Phuket and Krabi, generalised.

Three things make it work and each was found the hard way:

- **Screen space.** The two label layers and the two icon layers each carry
  their own transform -- `#world-map-labels` and `#flight-path-svg` ride the
  camera, `.gfx-landmarks` projects itself, a diorama sits under its own
  scaled `<g>`. A bounding rect is the one coordinate system all four agree
  on, so the rule needs to know nothing about how any of them are positioned.
- **80px, not 56.** The scenes are 119-132 px wide and 102-122 tall, and a
  word near the middle of one needs about half the art plus half itself to get
  out. CHIANG RAI's cheapest escape is 62px; at a 56px ceiling every direction
  was rejected and it stayed exactly where it was. The solver always takes the
  smallest shift that works, so raising the ceiling moved only the names that
  could not escape at all.
- **The art does not hold still.** `lmBob` translates every world landmark
  between 0 and -2px, forever. A rect read is one frame of that, so BANGKOK --
  measured as a 1px miss -- blinked in and out of contact at a completely
  parked camera, on a roughly six-second cycle. Every icon box is now grown by
  the bob's travel, so a near miss is treated as a hit and gets a real gap.

### When it runs, and what it costs

On parked commits only -- the same `commitMode !== "motion"` gate that already
guards `measure()`. Between commits every layer rides the same transform
together, so a word that was beside its icon stays beside it, and the offsets
are stored (`__ox` / `__oy`) and re-applied by the existing position setters
rather than the labels being rebuilt. Nothing is created or destroyed.

Running it on motion commits as well was considered and rejected. It is cheap
enough -- p50 **0.6-1.1 ms**, max 2.6 ms for 47 names against 54 icons -- but
the scenes are still animating in during the arrival, so re-solving every
120 ms would make the names hop around while the camera flies. A stable word
that a scene briefly passes under reads better than one that jitters, and it
stays legible throughout because of the layering fix. That is the one honest
gap: for about a second during arrival and departure, a few names overlap the
scenes again. At rest -- which is what anyone actually reads -- every view is
clean.

A bug worth recording: the first wiring called `api.placeNames()` from
`onMapReady`, where `api` is a local of `commitView` and not in scope. It threw
on every commit and the pass never ran; the collision counts came back
completely unchanged, which is what gave it away.

## The country stop is not a place

A regression suite over the whole transition lifecycle found exactly one real
bug, and it had one cause.

**Switching country while PARKED in another did not move the camera.** The
cards, the destination panel and `data-country` all followed; the map did not.
Measured: Thailand -> Netherlands left `data-country=netherlands`, `z` still
**8.00**, and **zero cards on screen** -- Thailand's had been torn down and the
Netherlands' never arrived, because they are revealed by the arrival. The
reader was stranded in the old country's view with no cards at all.

The cause is the first guard in `goTo`:

    if (idx === phase && !shot) return true;      // "already at this stop"

Right for `world` and `contact`, which are fixed places. The country stop is
not a place -- it means *wherever CO is* -- and that is only re-resolved while
a shot is actually running. `enterCountry` swapped the active country and then
called `goTo("country")`, which saw the camera already at the country stop with
nothing in the air and returned `true` having moved nothing.

It passed unnoticed because the *other* switching path works: clicking a second
country while a shot is still flying re-aims the shot that is already moving
(that was the earlier "enter refused" fix). Only the parked case was dead, which
is why Test E passed and Test B failed.

### The fix

There is no sideways leg between two countries -- a shot moves `camP` along
0..1..2 -- so the camera takes the two legs that exist: out to the world, then
in again, chained through `goal` exactly as a multi-stop `goTo` already is.
Three things were needed, and the second and third were found by testing the
first:

1. `enterCountry` detects "parked at the country stop, different country" and
   starts the outward leg with `goal` set to the country stop.
2. **The swap is deferred to the world view.** Doing it at the click re-framed
   the parked camera instantly -- the first build jumped from Thailand's
   z=8.00 to the Netherlands' z=26.63 and only *then* flew out and back, so the
   reader saw the destination for a second before travelling to it. A
   `pendingCountry` is applied in `completeShot` when the camera reaches the
   world view, before the next leg is requested. The camera leaves Thailand
   still looking like Thailand.
3. **`clearActiveCountry` no longer fires while passing through.** It ran on
   every landing at phase 0, which reset CO to the default country in the same
   tick the inbound leg was requested. It is now gated on `goal == null` -- the
   camera has come to REST at the world view, rather than passing through it.
4. **A stale `pendingCountry` can no longer overwrite a newer choice.**
   Thailand -> (Netherlands) -> India a second later landed on the
   *Netherlands*, because the queued swap fired after India had been chosen.
   Any newer intention -- another `enterCountry`, or `goHome` -- clears it.

Measured, the move now reads: Thailand held at z=8.00 for the first second
while its cards fade, out through 7.06 / 2.86 / 1.16, the swap at the world
view (z=1.02), then in through 2.59 / 12.45 / 25.83 to 26.63 with the
Netherlands' two cards. No jump at either end.

### What the audit did NOT find

Worth recording, because the brief asked after a long list of usual suspects
and most of them are simply not there. Over 30 enter/exit cycles the DOM
(5556), country paths (2940), label nodes (22), card nodes (8), detail groups
(2), canvases (2), SVGs (84) and running animations (114) were all **flat**;
net listeners **0**; peak concurrent `requestAnimationFrame` callbacks **1**;
uncaught exceptions **0**. There is one render loop, one camera, one progress
value and one transition owner, and nothing accumulates. No geometry, material
or texture is recreated during a transition -- the detail groups and the
terrain canvas are built once and reused.

### Results

| test | before | after |
|---|---|---|
| A world <-> country, both countries | 4/4 | 4/4 |
| **B switch country while parked** | **0/2** | **2/2** |
| C reverse mid-flight | 1/1 | 1/1 |
| D 30 repeated cycles | 1/1 | 1/1 |
| E rapid switching mid-flight | 1/1 | 1/1 |
| F interrupt at 300/800/1500/2500 ms | 4/4 | 4/4 |
| G resource accumulation (10 checks) | 10/10 | 10/10 |
| H labels, fonts, duplicates, cards | 4/4 | 4/4 |
| **total** | **25 passed, 2 failed** | **27 passed, 0 failed** |

Plus a second suite for the switching cases the first one does not reach: all
four parked country pairs in both directions, interrupting a country-to-country
move with a third country, interrupting it with the logo, and clicking the
country you are already in (which must stay a no-op) -- **7 passed, 0 failed**,
0 exceptions.

Test B as the brief wrote it -- `Netherlands -> Belgium -> Germany -> France`,
`Thailand -> Laos -> Cambodia -> Malaysia` -- cannot be run: `pickCountry`
refuses any country without tour data and answers "No tours available here", so
Belgium, Germany, France, Laos, Cambodia and Malaysia have no country view at
all. The three that do (Thailand, India, the Netherlands) are tested in every
direction instead.

There is no production build to run: `package.json` has `dev`, `start`, `audit`
and `email:test`, and the site is one static file served by `server.js`. The
project's own `npm run audit` reports 0 vulnerabilities.

## The set, not a border round a web page

The tube already had a real CRT silhouette -- a superellipse face generated in
px from the viewport, every side bowing outward, with a bezel, a rim and a
recess. What it lacked was *thickness*. The refinements are all on the frame
and the glass perimeter; not one of them moves a pixel of the map.

| | before | after |
|---|---|---|
| bezel depth (`bez`) | 18 | **32** |
| recess shadow | 64px stroke, .50 alpha, blur 11 | **88px, .62, blur 15** |
| corner falloff | r 260, .20 | **r 330, .27** |
| plastic shadowing onto the glass | -- | **new `crt-edge-dark`**, 5px, .55, blurred |
| rim highlight | .13 | **.16** |
| sheen on the upper glass | -- | **new `crt-top-g`** |

`bez` grows the frame OUTWARD -- `outer = face(p - bez, r + bez)` -- so a
heavier cabinet costs no picture at all. The glass path is defined by `p`, `r`,
`bx` and `by`, and none of those changed: `computedR` is 124 before and after.

### The corners could not get rounder, and here is the evidence

The brief asked for significantly rounder corners. They are already at the
maximum the header allows, and seven candidates were rendered to prove it. The
logo sits 40px from the left and **23px from the top**; the glass boundary near
that corner is at `p + by` = 18px. Every rounder face eats the "G":

| candidate | r | bow | k | result |
|---|---|---|---|---|
| current | 124 | 12/10 | 0.92 | `Gezeceyik!` -- intact |
| rounder corner | 124 | 12/10 | 0.78 | `ezeceyik!` |
| + more bow | 134 | 18/13 | 0.78 | `ezeceyik!` |
| roundest | 146 | 22/15 | 0.70 | `Zeceyik!` |
| trade top bow for corner | 150 | 20/4 | 0.80 | `ezeceyik!` |
| lower inset too | 160 | 22/3 | 0.75 | `ezeceyik!` |
| middle ground | 140 | 18/6 | 0.82 | `Gezeceyik!` -- G grazed |

`k` is the corner handle length as a fraction of `r` (a circle is 0.55): larger
hugs the frame, smaller cuts the corner off. Rounder means smaller, and smaller
means less glass exactly where the logo is. The existing cap in `fit()`,
`2.5 x room + 24`, had already found this limit from the other direction.

A visibly rounder tube needs the header moved in -- the logo to roughly 64px
from the left and 40 from the top -- which is a branding change this round was
told not to make. Left alone, and flagged.

### Barrel distortion: tried, measured, reverted

`--vf-curve` was raised to 54 and 68. The displacement samples toward the
centre, so a bigger scale MAGNIFIES the picture rather than bowing it: compared
side by side at the right edge, Tokyo and the Shanghai label visibly grew and
walked outward. That is an apparent change of map zoom, which this round is
explicitly not allowed to touch, so it is back at 40. The glass reads as curved
from the silhouette, the recess and the corner falloff instead.

### Tested

Rendered and inspected at **1024x768, 1280x800, 1440x900 and 1920x1080**: the
corner curve is symmetrical and consistent, and the logo is fully on the glass
at every one. A destination click goes through the frame at all four widths
(z 1 -> 8 each time, so nothing is swallowing pointer events), with **0**
uncaught exceptions. The frame SVG is `pointer-events: none` and unchanged in
that respect.

## Where the frames actually go

The report was severe FPS drops across the site, worst when scrolling into the
map, recurring after days away. Profiled before changing anything.

### What the site actually does, measured

| | p50 | p95 | frames > 33ms | long tasks |
|---|---|---|---|---|
| idle, world view | 16.7ms | 20.0 | **0** | 0 |
| landing page, slow scroll | 16.7ms | 19.3 | **0** | 0 |
| landing page, fast scroll | 16.7ms | 20.0 | **0** | 0 |
| scroll back up | 16.7ms | 20.0 | **0** | 0 |
| enter Thailand | 16.7ms | 17.4 | 11 | -- |
| exit Thailand | 16.7ms | 17.6 | 9 | -- |

At dpr 2. **Scrolling is clean** -- zero long frames, zero long tasks, in both
directions and at both speeds. A cold load with the cache cleared costs 3 long
tasks totalling 429ms, and that is all of it.

So the site holds 60fps and spends about ten frames per country leg over
budget. I could not reproduce a sustained drop, and I am not going to claim I
fixed one.

### The one real cost, and it is not what the brief lists

A CPU profile across a whole flight: **68.3% idle, 17.1% browser internals,
JavaScript about 5%**, the top entries all d3-geo. The main thread is not
saturated. Disabling whole layers one at a time barely moves the number --
without the CRT/film stack 892ms lost against a baseline of 863, without the
tube 800, without the terrain canvas 841, without the country SVG 754, without
the backdrop filter 803. No layer is the problem.

The project's own `?debug=perf` says where it is. Per flight, 8 commits:

| | median per commit |
|---|---|
| `countries` | **51.8ms** |
| of which `pathGen` | **46.7ms (90%)** |
| `detail` | 30.8ms |
| water, lines | 0.8ms, 3.1ms |

`pathGen` is d3 turning geometry into SVG path strings for every drawn country,
once per commit. Eight commits times ~82ms is the ten long frames, exactly.
That is the whole transition cost and the only thing worth optimising.

### A regression this work introduced, measured and owned

The previous round gave Thailand its neighbours at 1:10m so shared borders stop
coming from two datasets. That geometry is re-projected on every commit:

| | `countries` median | `pathGen` total |
|---|---|---|
| before (no neighbours) | 35.4ms | 267ms |
| after (shipped) | **51.8ms** | **349ms** |

A 45% rise on the hot path, bought with the border fix. It is visible in the
difference between the two destinations: Thailand carries 34 neighbours and
commits at 50.3ms, the Netherlands carries 13 and commits at 20.5ms.

Two ways out were tried and rejected on evidence:

- **Thin the neighbours further** (1/3000 instead of 1/6000 of the window,
  ~1.7 device px). It cut 24% of the vertices, but the neighbours exist so a
  shared border is drawn from ONE dataset, and 1.7px of quantisation is wider
  than the 0.6-0.85px stroke -- it trades the seam back for the saving.
- **Apply the tier by camera depth** (only above `--geo` 0.45). This works
  completely: per-commit `countries` goes 51.3ms -> **34.3ms**, back to the
  35.4ms baseline, because the wide commits stop carrying vertices that are far
  below a pixel. It is not shipped because it switches geometry source at a
  zoom threshold, which the border round explicitly ruled out, and the switch
  is not small: at the settled view 1:10m against 1:50m neighbours changes
  **15.5% of the frame** by more than 30 levels. It lands at z=6.38 mid-flight
  where motion may well hide it -- but "may well" is a hope, not a measurement,
  and the attempt to measure it frame-by-frame was run at a viewport where the
  map never engaged. The code keeps the numbers in a comment; the switch is one
  block to restore if the trade is wanted.

### Environment, which is where "after days away" points

Three stale dev servers were running on this machine:

| process | age | serving |
|---|---|---|
| `vite` from `~/Downloads/gezeceyik-main` | **34 days** | :5173, a different and much older copy of the project |
| `node server.js` (pid 67878) | 8 days | this project |
| `node server.js` (pid 89230) | 7 days | this project, a duplicate |

All at ~0.1% CPU, so none of them can slow a frame, and nothing here was killed
-- they are the user's processes. But a month-old Vite on :5173 serving a
24 kB `index.html` from February is exactly the kind of thing a reopened tab
lands on, and it is worth checking which port the slow page was actually on
before blaming the renderer.

### The safeguard

`tools/perf-check.mjs` runs the sequence and prints the numbers, so a
regression is a number rather than a feeling:

    node server.js &
    node tools/perf-check.mjs --cycles 20 --dpr 2

It reports frame p50/p95/max, frames over budget, per-commit `countries` and
`pathGen`, and whether DOM, paths, labels, cards, canvases, SVGs and running
animations are flat across the cycles. The thresholds to watch are written at
the top of the file with the values measured here.

### Still unexplained

The reported symptom. Everything measurable on this machine says 60fps with ten
hitches per transition, and headless Chrome is not the reader's browser -- it
composites differently, and the in-app preview pane throttles rAF to 1fps so it
cannot be used to check. If the drops are reproducible, `tools/perf-check.mjs`
run on the machine that sees them, and which port the page was served from,
would settle it.

## The destinations panel, rebuilt as a list

It was three bordered plates stacked inside a fourth bordered plate -- a menu
laid over the map rather than part of it. The data, the markup hooks and the
state are unchanged; what changed is what they look like.

| | before | after |
|---|---|---|
| row treatment | a bordered, filled plate each | no border, no plate -- a hairline between rows |
| nesting | panel border + row border, two deep | one hairline on the panel |
| width | 166-208px | 150-182px |
| row height | 34px, uneven padding | **36px**, uniform |
| header | title + a plain rule | title + tally + a scale bar |
| hover | plate turns solid orange | the plate lightens, the edge marker warms |

**The hover used to move the text it was under.** `.dest-item__rule` was a 9px
dash sitting in the flex flow that grew to 16px on hover, pushing the name
sideways by 7px -- a layout shift on the one element the pointer is aiming at.
It is now a 2px bar on the row's left EDGE, absolutely positioned, and only its
colour changes. Measured: maximum horizontal text movement on hover **0.0px**,
from 7px.

The rows run full bleed, so the hit area and the separators reach both edges of
the plate; the whole row has always been the button and still is.

The ornament is a **scale bar** -- a hairline the width of the plate with a
short accent run at its left end. One piece of decoration, and the kind an
atlas actually carries. The tally beside the title is written by
`buildDestPanel` from `tourCountries()`, the same array the rows come from, so
it cannot disagree with the list under it: it reads `03`.

### The selected state, and when it is reachable

`.dest-item.is-current` is driven by `syncDestPanel`, which reads
`countryEntered && CO` -- the map's own state, not a second one. It is worth
recording when that is visible, because at rest it never is: the panel only
shows at the world view (`body.at-world`), and arriving at the world view
clears the selection by design. Sampled through a click on the Netherlands:

    t+0.00s  panel 1.00  at-world  current (none)
    t+0.26s  panel 1.00  at-world  current netherlands
    t+0.78s  panel 0.68             current netherlands
    t+1.04s  panel 0.06             current netherlands

So the chosen row lights at full opacity and holds through the fade out. That
is the whole life of the state, and it is correct -- there is no selection to
show once there is nothing left to choose.

### Tested

Rendered and measured at **1920x1080, 1440x900, 1280x800 and 1024x768**: the
panel's four corners are inside the curved screen path at every one (tested
against `#crt-in-p` with `isPointInPath`, not by eye), row height is uniform
(36px, 33px under the narrow rules), and the count reads `03`. Switched to
English at each width -- Thailand / India / Netherlands, no ellipsis on any row.
Hover, keyboard focus and the current state were each driven and measured.

The narrow-width rules had to be rewritten with the structure: they set
`padding: 13px 11px 11px` on the panel, which with full-bleed rows would have
indented them twice and pulled the hairlines in off the plate.

Nothing was added that runs: the change is CSS plus one `textContent` write at
build time. 27/27 transition tests pass with 0 exceptions, and `perf-check`
reports p50 16.7ms, commits 49.7ms (50.3 before) and resource counts flat.

### The target and the caption

Two things were wrong with the floating list once it was in place: the names
were barely bigger than their own glyphs to click, and the caption over them had
been tuned so quiet it stopped being readable.

**The target.** `#dest-panel` is `width: max-content`, so the row's padding is
what sets the target -- no wrapper, no box, nothing painted. Padding-left stays
at 14px so the words do not move; the room goes right and vertical:

| | before | after |
|---|---|---|
| hit area | 121 x 35 | **145 x 44.5** |
| slack right of the text | ~10px | **56px** |
| background / border / outline | none | **still none** |

Verified by driving the pointer rather than reading the CSS: hover fires over
the text, at the far right of the empty space, and at the top and bottom edges,
and at every one of those points the computed background is
`rgba(0, 0, 0, 0)`, the border is `0px` and the outline is `none` -- the area is
generous and invisible. A real click dispatched 8px from the right edge of the
third row entered the Netherlands. Adjacent rows touch but never overlap.

**The caption.** It was 0.5rem at 0.66 alpha with 0.3em of tracking, which is a
decoration rather than a word: measured against the Pacific it was under the
names, which were themselves only 1.38-2.24:1 before the halo went in. Now
0.6rem, weight 700, tracking 0.2em and a warm cream at 0.96:

| | contrast over the map |
|---|---|
| DESTİNASYONLAR | **5.46:1** |
| Tayland | 5.30:1 |
| Hindistan | 6.25:1 |
| Hollanda | 6.27:1 |

All four clear AA, with no box behind any of them -- the separation is the
five-ring halo each glyph carries.

### A leak that was not one

`perf-check` reported `animations 114 -> 119` after cycles and called it a leak.
It is the list's own entry animation: one `dest-in` per row, three of them,
caught mid-run because the sample was taken right after the world view came
back. Checked across 8 cycles -- exactly 3 while running, 0 once settled, total
back to 114 every time. The harness now waits for the page to go quiet before
judging, so it stops crying wolf.

### Tested

Four widths (1920x1080, 1440x900, 1280x800, 1024x768): the list sits inside the
curved screen path at every one, rows 39-47px tall, nothing clipped in Turkish
or English. Hover, keyboard focus and the selected state each driven and
measured. 27/27 transition tests, 0 exceptions. `perf-check`: p50 16.7ms,
commits unchanged, resources flat.

## Every direction, not four

The label placer had a real collision system — screen-space boxes, icons
inflated by the landmark bob, a smallest-shift rule — and it still left names
on top of each other. Two faults, both in where the candidates came from.

It derived its escape directions from the ICONS a name overlapped, and only
from those. A name whose only problem was another NAME produced an empty
candidate list and never moved: at 1920 Bangkok steps 35px down off its temple
and lands on Singapur, which touches no icon, generates nothing, and stays
underneath it.

And the four candidates were single-axis jumps to a blocker's far edge, which
cannot leave a cluster that boxes a name in on two sides at once. At 1024,
Berlin, İstanbul, Barcelona and Cairo all ran out of candidates and sat where
they were authored — while a clear spot was 50–66px away on a diagonal.

Both are now one search: rings outward from the authored spot, 4px at a time,
24 directions per ring, ordered level-first so a word still prefers to sit
beside its dot. Distance is the outer loop, so the first clear position found
is also the nearest. 0.5–0.8ms for all 25 names, and it runs when the camera
parks, not per frame.

Language and viewport were the two inputs nothing re-ran it for. `Singapur` →
`Singapore` is 9px wider and walked straight back into the temple; dragging the
window from 1440 to 1280 produced 4–16 overlaps, though a cold load at 1280 was
always clean. Both now re-run the same pass — the lang event after the text is
written, the resize on the debounce that already re-anchors the names.

Verified at 1024/1152/1280/1440/1920/2560 cold, across seven live resizes, in
Turkish and English, and entering and leaving all three countries: 0 label-label,
0 label-icon, 0 outside the screen.

## Printing, not interface

The names were set in Inter 600 caps, near-black ink (#141d0e) inside a solid
3px near-white outline. Maximum contrast, and the reason they read as stencilled
UI rather than cartography — and the reason they appear to flicker: the CRT's
scanline, roll and grain layers all paint above the label layer, and a hard
black-on-white boundary is exactly the edge those layers modulate most. Nothing
animates the colour; there is no keyframe touching a label's fill anywhere.

Playfair Display was the first attempt and was the wrong serif for the job.
It is a display face: high stroke contrast, sharp wedge serifs, drawn for
headlines. At 10px in letterspaced caps under a solid outline it came out
angular and spiky — not calmer than the sans it replaced, just pointier.

The names are now **Libre Baskerville 400**, added to the font link in `<head>`
and the only face on this page fetched for the map rather than the interface.
Baskerville is the opposite kind of serif: even stroke weight, blunt bracketed
serifs, cut to stay legible small. Its cap height is large for its point size,
so the optical size that matched took a smaller number (9.6px against
Playfair's 10.6px), and the tracking came down from 0.18em to 0.1em — the wide
spacing had been doing the work the face should do. Warm ivory on a solid sepia
edge, one treatment for both label systems at every map style, so there is
nothing left to cross-fade between.

There is no canvas text, no Three.js, no SDF atlas and no cached label texture
anywhere in this project: both systems are SVG `<text>` reading the same
`--city-*` custom properties, which is why the face is one line to change.
SVG `<text>` does not wrap, and none of these elements has a `tspan` child, so
`RIO DE JANEIRO` is one line by construction rather than by a rule that could
be overridden — measured at 102x12px against a 15.4px two-line threshold.

A font that is declared is not a font that renders. Verified on a cold load by
measuring the same string through the real stack and through the fallback
alone: 172.4px against Georgia's 151.3px, with `Libre Baskerville 400` reported
loaded in `document.fonts`.

Readability here is the weaker of two edges: the glyph against its halo, and
the halo against the map. The halo edge binds, and a translucent halo collapses
it to 2.3:1 because the terrain shows through. Solid sepia holds it. Measured by
shooting each view twice, with the names visible and hidden, and diffing:
median 2.54:1 before, 3.52:1 now, with the worst cases (Cairo over its own
pyramids, Sydney over dark sea) level or better.

## The outline, removed

The dark edge around the names was one mechanism in one place: an SVG `stroke`
on both label rules, with `paint-order: stroke fill` so the stroke drew first
and the ivory fill painted over it. That is what makes a dark outline around
light letters. Two rounds had thinned it (3px, then 2.4px) without removing it,
which is why it kept coming back in screenshots.

It is gone rather than reduced, along with the `--city-halo` and `--city-halo-w`
tokens that fed it. There was nothing else to remove: no `-webkit-text-stroke`,
no `text-shadow`, no filter, no duplicate text element underneath, and no canvas,
Three.js, SDF atlas or cached texture anywhere in this project. Verified from
the rendered style rather than the stylesheet — 47 label elements at the world
view and in a close-up, zero with a stroke, paint-order, text-shadow or filter,
one single fill (`rgb(246, 236, 216)`), no duplicated visible text.

What it costs is worth recording. The halo was carrying the names over pale
terrain. Measured by diffing a render against the same render with the names
hidden, the 25 world labels now sit at a **2.58:1 median, with 21 of 24 below
3:1**; Cairo over the Sahara returns no reading at all, because the ivory
glyphs barely differ from the sand under them. Solid black on the same map,
with no outline either, measures **3.45:1 median with 4 of 25 below 3:1** — this
map is light across two thirds of its area, so dark type fits it better than
light type does. That is a one-token change (`--city-ink`) if the ivory reads
too softly in use.

## Amber, not ivory

The three names were set in the same aged ivory as the map's own paper, which
is why they sank into it. They are now the warm sand the atlas already uses for
land, pushed brighter so it also carries over the ocean the panel floats on:
`rgb(224, 176, 130)` at rest, `rgb(243, 203, 158)` on hover and focus, and
`rgb(228, 139, 94)` for the selected line — the accent (`#d96a4e`) warmed
slightly so it sits with the amber instead of shouting over it. Hover is still
a MOVE and selection still a COLOUR, so the two states never say the same thing.

Warming cost nothing measurable, which was not obvious and took two
measurements to establish. Compared glyph-to-map alone, the amber looks 40%
worse than the ivory (1.62:1 against 2.59:1) — but that comparison hides the
text-shadow, because the shadow belongs to the same element and disappears with
it. Readability here is the weaker of two edges, glyph against its own shadow
and shadow against the map, and the binding one is the shadow's, which the text
colour does not touch: 2.89–3.07:1 in amber against 2.85–3.03:1 in ivory. The
glyph-against-shadow edge falls from ~8:1 to ~5:1 and stays well clear of AA.

The heading was warmed in hue only, with its luminance held, so it harmonises
with the names without moving its contrast or losing its rank — it is still
smaller, tracked wider, and never the amber the names carry.

## The marker, and why colour alone was not enough

The hover marker is `.dest-item__rule`: an 8x1px line that scales out from
nothing beside the hovered name. It was painted with `--accent` (#d96a4e),
which is shared with buttons, links and headings across the whole page — so it
now has a token of its own, `--dest-rule`, and the accent is untouched. The new
colour is `rgb(201, 122, 69)`: the same clay, moved from hue 14 to hue 24 and
desaturated, which is the orange the map's own roofs and deserts are painted in
rather than a signal colour.

Changing the colour was not enough on its own, and measuring said so before the
screenshots did. A muted terracotta sits at almost exactly the ocean's
luminance: the mark measured **1.07:1 against the map**, which is invisible
whichever warm orange is picked — raising saturation would only make it a
signal colour, which is what the brief rules out. What separates it is an edge.
It now carries the same two-ring dark shadow every other element in this panel
already has; no spread, no colour, no glow. The line itself is unchanged —
still 8x1px, still grown by the same transform on the same transition.

Variants shot at 6x and compared: 1px with no shadow is washed out, 1px with the
shadow reads cleanly, 2px reads strongly but changes the line's weight, and 14px
wide closes the gap to the type. The hairline with a shadow is the one that
keeps the existing design and is still visible.

## One destination, and a planner instead of a package

The Netherlands is now the only destination the site offers, and what it
offers is not a tour with dates on it.

### The switch

`COUNTRIES` carries two new flags. `active: false` takes a country out of the
rendered interface; `planner: true` says its product is the custom-tour
planner rather than fixed-date cards. Nothing is deleted: Thailand's four tour
cards, its `TOURS` entries, its route, its diorama, its stage machinery, its
close-up tile and its 1.5MB of detail geometry are all exactly where they
were, as is India's.

**To bring Thailand or India back, set `active: true` on it.** That is the
whole change, and it was tested by making it: Thailand reappears in the
destination panel, its four tour cards come back, the "Yaklaşan turlar" block
returns and the camera parks on Thailand again.

It works because `hasTour()` was already the single predicate behind the
destination panel, the map's hover guard, the map's pick guard and
`enterCountry()`. The flag went in there, so a country goes and comes back
everywhere at once and cannot end up half-wired.

Two things had been quietly relying on Thailand being first, and both had to
be told otherwise:

- `DEFAULT_COUNTRY` was `COUNTRIES.thailand`. It is now derived from the flag,
  so the camera parks on a country the panel actually offers.
- The map module keeps its own `destIso`, defaulting to Thailand's 764, and
  the page only ever told it about a CHANGE. With the active country coming
  from a flag there was no change to report, so the two started out
  disagreeing: the Netherlands' detail and city-label groups stayed hidden
  while Thailand's stayed visible, and entering the Netherlands drew Krabi,
  Chiang Rai and five more off the side of the screen. The page now says which
  country it is on once, where the map first exists.

A third thing was specificity: `#thailand-zoom-viewport > #landing` sets the
landing block's display in four places, and two IDs beat the one in
`body.guided-only #landing`. The rule had to go two IDs deep to win.

### The planner

The curated section was already in the file, complete with city buttons, a
date range and a summary, behind a `hidden` attribute and a coming-soon
overlay whose own comment named the switch. So it was extended rather than
rebuilt: same card, same steps, same CTA, same date inputs.

Everything the reader picks lives in one object, `PLAN`. The markup holds no
numbers and the summary holds none either; the itinerary is regenerated from
`PLAN` on every change rather than edited in place, which is why dates,
destinations and day counts cannot drift apart.

- Dates are parsed at noon, never midnight -- a `yyyy-mm-dd` read as UTC
  midnight and printed west of UTC comes out as the previous day, which would
  put every itinerary date one off for half the world.
- Guided days are clamped to the trip length, and the default follows the trip
  (one day short of it, leaving the departure day free) until the reader
  touches the control. Clamping alone was not enough: with no dates yet the
  count was clamped to 0 at load and stayed there after dates were picked, so
  the first itinerary anyone saw was nothing but free days.
- Guided days are laid out in contiguous blocks per city, as even a split as
  the count allows, because two cities over three days means two days in one
  and one in the other -- not a city swap every morning.
- Cities are visited in the order they were clicked. Choosing the sequence is
  choosing the clicks.

### What is actually sent

`/api/booking` already existed and already works -- the same endpoint the rest
of the site's forms post to, via `sendInquiryEmail`. The planner reuses it
rather than adding a path. A request is only called sent after the API has
said so; every failure mode was driven and checked (503, 429, and a dropped
connection) and none of them produces a success message. A dropped connection
used to surface fetch's own "Failed to fetch", which is browser wording and no
use to anyone -- it now falls back to the address that always works.

No prices are shown. The old builder priced two cities and four add-ons; the
product is now guiding on dates that have to be confirmed first, and there is
no honest figure to put next to Utrecht or The Hague. `CURATED_CONFIG` keeps
its data for whoever wants it back.

## The package card, and a planner behind it

The country view had stop cards for Amsterdam and Rotterdam but nothing that
named the product, so the left of the screen read as empty. There is now a
package card there: `01 / Hollanda / Kendi tarihlerin. Kendi şehirlerin. /
KİŞİYE ÖZEL TUR / TURUNU PLANLA`, with a slow pulse on the availability dot.

It borrows `.tz-card`'s surface -- the paper texture, the asymmetric radius,
the three-layer shadow -- and overrides only what makes a projected card
projected. It is deliberately NOT inside `#th-dest-layer`: the cards in there
are placed from map coordinates every frame and `attachCardClicks()` indexes
them against `routeDom`, so a static card in that layer would be a card the
route system has to be taught to ignore. This one is pinned to the screen in
`.page-layer`, shown by `body.guided-only.th-deep` -- the same two flags the
rest of the feature already keys off -- and on a phone it moves to the bottom
rather than squeezing the map.

### Four steps over one object

The planner is a sheet with four panels: dates, cities, days, summary. Panels
are shown and hidden rather than built, and every control reads and writes the
same `PLAN`, which is why moving between steps, closing the sheet and
reopening it from either entry point all keep every choice. Both ways in -- the
card on the map and the CTA in the curated section -- open the same sheet.

### Thailand's day system, reused

Thailand's programme renders each day as `<ol class="timeline">` → `li
.timeline__item` → a round `.timeline__marker` badge carrying the day number,
beside a card. The planner's day list is the same markup, with the day's
controls where Thailand puts its summary text. The date was tried inside the
marker and does not fit -- that badge is a circle sized for "1. GÜN" -- so it
sits at the head of each day's card with a line to itself.

Each day carries a city select (including "free day"), its activities with a
× on each, an add control offering whatever is left for that city, and a free
toggle. A day the reader edits is marked `touched` and is theirs: changing the
dates, the cities or the guided-day count re-flows every other day around it.
A touched day whose city is later removed from the trip falls back to the
automatic answer rather than pointing at a city no longer in the plan.

Two days in the same city do not get the same three suggestions twice: each
further day in a city takes the next slice of its pool and wraps.

### The suggestions are suggestions

There is no activity database in this project and no live availability
anywhere in it, so `PLAN_ACTS` is written as what it is -- ideas for a day,
tagged by interest, each one a place or a stretch of a city rather than a
product. The interests chosen in step 2 reorder them; choosing none leaves the
city's own order, so a reader who skips that step still gets a sensible day.
The step that shows them and the summary both say nothing is reserved.

No fixed package price is shown anywhere, because the project has none to
show. The sheet says a quote follows once the plan is agreed, and that sending
a request is not a booking.

## Four changes to the Netherlands view

### The stop cards are off the render path

The two floating cards were built from `C.dests` like Thailand's, projected
from map coordinates and written to on every frame. `cards: false` on the
country stops them being BUILT -- no card DOM, no leader line, no coordinate
dot -- and the frame loop returns early for a stop that has no card, so the
~18 attribute writes each one cost per frame are not skipped, they are not
reached. `dests` is untouched: the coordinates still place the dioramas, the
planner still names the cities, `hasTour()` still counts them.

### The duplicate Rotterdam icon

There was one diorama, with two things in it competing to be the landmark: a
pair of container gantries on the left and the Erasmus pylon at the right of
frame. At map scale the gantries read as two near-identical icons standing
next to each other. The art is now the bridge alone -- pylon, stay fan, deck,
two piers -- on the same coordinate, at the same scale, in the same two
planes. Removed from the ART, so nothing draws it at any zoom or after any
reload.

### Icons that read against the terrain

Measured as figure against ground, the Dutch scenes were at 1.13:1 and 1.26:1.
A warm wash behind each scene was tried first and measured as noise (+0.02),
which makes sense: most of a scene's footprint IS the art, so a backing wash
barely shows. The art carries it instead, through the `DIO_TINT` hook that was
already there for exactly this -- brick to terracotta and down in value, roofs
darker, creams up toward paper. Best-edge contrast 2.14:1 -> 2.40:1, internal
range 3.26 -> 3.92 (Amsterdam) and 3.77 -> 4.93 (Rotterdam). No outline, no
glow, no saturation lift.

### The FPS drop, measured rather than guessed

There is no GSAP, no ScrollTrigger, no React, no shader and no second render
loop in this project, so none of those could be the cause. What the profile
showed, per commit, on a Netherlands entry:

    0  countries 95.2ms (pathGen 89.1, drawn 241, culled 0)
    8  countries 13.4ms (pathGen 11.9, drawn  12, culled 229)

The first motion commit fires at z=1.13, where the viewport cull has nothing
to cull, so it re-projects all 241 countries. Two things were tried and
rejected on measurement: raising the commit gate so that commit never happens
(it does not remove the cost, it moves it -- 92.3ms at z=1.32 instead), and
`path.digits(0)` (quantises coastlines to whole pixels).

Three things were kept, each measured:

- **`path.digits(1)`.** d3 writes three decimals by default. One decimal is a
  tenth of a device pixel, so nothing moves, and the worst commit went from
  95.2ms to 62.7ms with the path strings 26% shorter. Settled edge energy
  5.55 before, 5.55 after.
- **The second settle.** Every flight ended with TWO full redraws, not one:
  the camera lands, `measure()` runs against the fresh paths, the country's
  centre moves, and the camera asks for a position 1.29px further down --
  which failed the settle guard's 0.5px tolerance and bought a 143ms
  re-projection. Mercator is scale-then-translate, so a pure pan adds no
  vertices and that redraw gained nothing. The tolerance is 2px now.
- **`syncPath(iso)`.** `measure()` needed one country's path to be current and
  asked for the whole map, 123ms of it, three times per settle.

Ten entries and exits, each measured on its own: lost time per entry 647-682ms
before, 505-597ms after, with the worst frame 159-172ms before and 127-146ms
after. Nothing degrades over the ten, and resources are flat.

**This is not a fix, it is a reduction, and the remaining spike is
structural.** Re-projecting 241 real coastlines cannot be made free, and the
honest alternatives both cost picture quality: fewer vertices, or riding the
CSS transform longer -- and `#world-map-cam` carries `will-change: transform`,
so it is a compositor layer and a longer ride is a scaled texture. The real
remaining fix is generating path strings across frames behind a double buffer,
which trades the spike for exactly that longer ride.

## Text that is a colour, not a faded primary

The planner's quiet text was written as the ink at 0.5-0.6 alpha, or as
`opacity` on the element. Both wash out over parchment, and `opacity`
compounds down the tree -- a 0.6 label inside a 0.6 block renders at 0.36. The
site already had `--text-dark` and `--text-muted`; the components simply were
not using them.

Three tokens now carry it (`--text-soft`, `--text-help`, `--rule`), plus one
more that turned out to matter most: `--terracotta-ink`. `#d96a4e` is a fill
colour -- against parchment it measures **2.97:1**, which is fine for a rule
or a dot and not fine for a 9px caption, and most of the planner's small type
was in it. White on it measured 3.43:1, which is what the day badges and the
CTA labels were.

Measured across all four steps, every text node against what is actually
behind it: **57 below AA before, 2 after** -- and those two are the disabled
`Geri` and the disabled reorder arrow, which WCAG exempts.

## No guided-day counter

It was a second place for the same fact. A trip's guided days are the days
that have a destination on them, which step 3 already decides day by day --
and the two could disagree: set the counter to 2, mark a day free, and the
summary said 2 while the plan showed 1. The counter, its state
(`PLAN.guidedDays`, `planDaysTouched`) and its plumbing (`syncPlanDays`) are
gone; `planGuidedCount()` reads the days themselves. The default is every day
but the last, and the reader turns individual days off in step 3.

## Twenty-seven destinations

Four groups -- major cities, historic towns, nature and coast, special places
-- as chips with a search over both languages. The chips are built once and
filtered by hiding, so a search can never lose a selection; a chosen place
stays on screen through a search that does not match it, marked with a dashed
edge so it does not read as a bad result, and the empty state counts only what
the search actually found. The four big cities keep their own suggestion
pools; everywhere else draws on its group's general ideas, written as general
ideas. Each day also takes a free-text note. More destinations than days is
not an error: the plan covers what fits and says so in one line.

## The flash I could not reproduce, and what I fixed instead

Screencast the page and measure every frame's mean luminance, and a black
flash stops being an impression. Across a fresh load, entering the
Netherlands, opening the planner, stepping through it, closing it and
wheeling back out -- 2459 frames -- the only dark frame was frame 0, before
first paint. Across ten open/close cycles -- 1358 more frames -- there were no
transient dips either: a flash is a frame much darker than the frames on both
sides of it, and there were none. The darkest frames in that run are the
scrim, which is a level the screen holds while the sheet is open, not a
transient.

There is no WebGL context, no renderer, no scene, no React and no second
animation loop in this project, so none of those could be losing a context or
remounting. The console is clean: 0 exceptions, 0 errors.

What I did find at exactly the moment described is a **compositing stall**.
Opening the sheet flipped it from `display: none` to laid out, which makes the
browser style, lay out, paint and composite ~200 nodes, two gradients and a
tiled noise texture in the same frame the dark scrim begins fading in:
**83ms on open, 77ms on close**. A stall that long while a 58%-dark backdrop is
already painting is what a flash looks like on a machine slower than this one.

The sheet now stays laid out and hides with `visibility` -- which also keeps
it out of the tab order and the accessibility tree, as `display: none` did and
an opacity-only hide would not. **Close went 77ms to 19ms; open went 83ms to
about 65.** What is left is the first paint of the dialog itself: measured,
the noise texture is ~7ms of it and the scrim ~12ms, and even with both gone
it is still ~55ms, because 960x828 of text, inputs and chips has to be painted
once. Removing that would mean keeping the sheet painted permanently, which
costs the map a composited full-screen layer and breaks the accessibility
hiding, so it is not done.

**I cannot claim the flash is gone, because I was never able to make it
happen.** Headless Chrome renders through SwiftShader, not the GPU, so the
compositing path where this kind of artefact usually lives is not the one I
measured. If it persists, the thing to capture is a screen recording at the
moment of opening.

## The card was beside the sheet, not behind it

The sheet is 960px centred, so on a 1440 screen the package card sat in the
160px strip beside it -- behind the scrim, still lit, still taking the
pointer. Raising the sheet's z-index would have changed nothing: the card was
never on top of it.

It now leaves when the planner opens -- slides left and fades on the
transition it already had, with `visibility` so it cannot intercept a click
from under the scrim -- and comes back when the sheet closes.

The first version of that rule did nothing, and the reason is worth keeping:
`body.guided-only.th-deep .pkg-card` is the rule that shows the card and
carries three classes; `body.planner-open .pkg-card` carries two and lost.
Verified over ten cycles: `visibility: hidden, opacity 0, pointer-events:
none` while open, back to `visible, 1, auto` every time it closes, and the
planner reopens on the step it was left on with its dates, cities and days
intact.

## The step stutter was the map, not the planner

Every step switch cost one long frame: 54-66ms each, 32 of them over 32
switches. The obvious suspects were all wrong, and the control experiment is
what showed it. Idle with the planner open: 0 long frames. 32 no-op round
trips: 0 long frames. 32 real switches: 32 long frames. So it was the switch
-- but turning off the panel fade, the sheet's box-shadow and its
fit-content height changed nothing at all, and `plannerGo()` itself measured
3-6ms.

Chrome's own counters settled it: per switch, layout 1.6ms, style 3.8ms,
**script 49ms**. Something in the click path that was not the planner.

`onMapClick` is a WINDOW listener, and it runs `featureNear()` -- a
geoContains sweep over 241 country polygons -- on every click anywhere on the
page. Clicking a step tab inside a dialog that covers the map was running a
full map hit test. One click, measured end to end: 55.9ms.

It now returns early while the planner is open. 32 switches: **32 long frames
to 0**, p95 61.6ms to 17.6ms, max 73.3ms to 18.2ms. Twenty forward/backward
cycles: max 21.8ms, no long frames, DOM and animation counts flat.

## Stability audit

### What the architecture actually is

Worth restating because the symptom list kept pointing elsewhere: there is no
React, no Three.js, no WebGL context, no GSAP and no ScrollTrigger in this
project. One `<canvas>` for the terrain and one for the cursor wake, both
created once. Two self-perpetuating rAF loops: the master camera timeline and
the cursor trail -- separate systems, neither duplicated. Two `scroll`
listeners, which are two different closures (the camera's and a header class
toggle), not a duplicate. No obsolete second map implementation anywhere.

So no renderer is being recreated, no context is being lost and no scene is
being remounted, because none of those exist to begin with. The real faults
were two, and both were specific.

### Fault 1: leaving the Netherlands for another country stranded the camera

`closeCards()` dereferenced `n.card.classList` with no null check. A country
with `cards: false` has stops but no card elements, so every node has
`card: null` -- and `closeCards()` is called from `setActiveCountry()`, which
the deferred country-to-country swap calls INSIDE `completeShot()`. The throw
aborted `completeShot` before it could chain the second leg, so the camera
flew out to the world view and stopped there for good: the swap had already
happened (`data-country`, the stage, the labels all correct) but the camera
never flew in. Measured, Netherlands -> Thailand: z went 26.62, 1.6, 1, 1, 1,
1 ... and stayed.

It only broke in one direction, which is exactly why it read as intermittent:
Thailand -> Netherlands was fine, because Thailand HAS cards and nothing
threw on the way out. One guard fixes it. After: 26.62, 1.6, 1.14, 7.51, 8.

This was a regression from the round that took the stop cards off the render
path -- the frame loop got its guard and `closeCards()` did not.

### Fault 2: the site really did behave differently after days

Two development switches were remembered in `localStorage`, forever, with no
UI to discover or undo them:

- `gezMapStyle`. Open `?map=satellite` once to compare something and every
  later visit rendered the photographic terrain instead of the site's own
  illustrated map -- a different code path (`html.map-illustrated` gates the
  country fills, the detail layers, the water and the close-up JPGs), with no
  parameter in the URL to explain it.
- `gezDebug=nav`, which monkey-patches `addEventListener` and
  `requestAnimationFrame` for the life of the page and injects a script.

Both now live in `sessionStorage`: the choice still survives reloads in the
tab you are comparing in, and a new visit is always the real site. Any old
`localStorage` value is cleared on the way past, so a machine already stuck on
satellite recovers without anyone having to know why.

### Fault 3 (minor): a 404 every session

`maps/india-detail.json` does not exist. The fetch failed gracefully, but it
was a round trip and a red console line every time. `DETAIL_FILES` now says
which countries ship one.

### What the test suite found, and did not

30 enter/exit cycles, 20 rapid mid-flight reversals, 10 planner open/close
cycles, plus 6 direct country-to-country switches and an interrupted one:

- **Stale views: none.** Exactly one stage, one card layer, one detail group
  and one city-label group visible at every single observation, including
  after reversals at 200/450/900/1500/2100ms into a flight.
- **No accumulation.** DOM 5603 -> 5603, svgs 83 -> 83, canvases 2 -> 2,
  country paths 241 -> 241, heap 22MB -> 22MB.
- **No FPS degradation.** Long frames per cycle: 25,21,21 at the start and
  21,21,21 at the end. The same work, not more.
- **No black frames.** Measured as luminance per captured frame, not by eye.
- 0 exceptions, 0 console errors, 0 failed requests.

What remains is the known entry cost -- about 21 long frames over a 2.1s
flight, worst frame ~130ms, which is the map re-projecting real coastlines
and is characterised in "The FPS drop, measured rather than guessed" above.
It does not grow with use.

## The white specks were an undeclared custom property

`.vf-dust` paints seven small circles in `#fff3df` plus three hairs, and
`vf-dust-blink` raises the layer to `var(--vf-dust)` for 15% of every 1.4s.
`--vf-dust` was documented at the top of the vintage-film block (0 .. 0.6)
and **never actually declared anywhere**. An invalid custom-property
substitution makes the declaration `unset`, and `unset` on `opacity` is
`initial`, which is **1**. So the dust was blinking to full brightness
instead of a tenth of it.

Measured: computed opacity over one cycle went 0 -> 0.89 -> 1 -> 1 -> 0.21 ->
0. Isolated by shooting the page with the layer forced on and again with it
off and diffing, the layer at opacity 1 brightened **37 pixels by more than
25 levels, peak delta 102**. The same diff for the intentional layers: film
grain peaks at 16, electronic noise at 13, and neither brightens a single
pixel by more than 25. The dust was the only source of hard white specks.

The token is now declared, so no other `var(--vf-dust)` can fall back to 1,
and the layer itself is off -- the only effect removed. Grain, scanlines,
halation, vignette, light leak and the curved glass are untouched.

## Why country assets could arrive late

On a warm, fast connection nothing arrives late: measured, a click into the
Netherlands produces **zero network requests**, because `afterWorld` releases
the detail fetches as soon as the world map finishes drawing, long before
anyone can click.

Throttled to 1.6Mbps the ordering inverts. The destination panel appeared at
+12.1s and the Netherlands' detail geometry, 1:50m water, admin-1 lines and
rivers **started at +12.12s -- after the click**, so a country's fine geometry
was still arriving while the camera was already flying into it.

The map already had the right entry point (`loadDetail(key, now)`); nothing
called it on intent. Pointing at a destination row now starts that country's
detail and its close-up tile, and `pointerdown` does the same for a finger,
which never hovers. Both calls are idempotent -- the tile checks
`src || loading`, the detail checks its cache entry -- so repeated hovering
costs one request. Verified: hover at +726ms, detail/water/admin/rivers
requested at +1051ms, click at +1915ms.

What was NOT changed: the detail layer already fades in on `--geo`, the
camera's own depth, so a file that lands mid-flight eases in rather than
popping. Labels were measured too -- the largest post-arrival movement is
**5.1px**, at the instant of arrival, not a late reflow.

## The card in the way of the contact section

Scrolling from the world map to the contact details passed through a card
nobody asked for. Traced rather than guessed: the camera leg from the world
stop to the contact stop is ONE shot that drives `scrollY` from 0 to 1830,
and `#curated-section` is **873px of document sitting between the map stage
and the contact form**. So the whole section was dragged across the viewport
on the way past. Captured mid-leg at +760ms, the screen showed the Amsterdam
card and the "BİLMEN GEREKENLER" block ghosted over the world map.

It is not an obsolete component, a stray trigger or a stale timeline -- there
are no ScrollTriggers in this project and only one scroll-driven camera. It
is a section that was correct when the planner lived on the page and became
scenery when the planner moved into a sheet opened from the package card.

So it is superseded rather than deleted: one rule takes it out of the home
flow, and its markup, copy and CTA stay in the file. The inclusions it
carried are already in the planner's own step 4, and the planner is still
reached from the map card. The contact stop moved from scrollY 1830 to 957 --
exactly the 873px the section occupied, so no gap was left behind.

Verified: five slow down/up cycles, a fast multi-notch scroll and a reversal
mid-leg, sampling every ~120ms through each leg -- **0 frames with the card
visible**, contact reached at y=957 every time, back to y=0 every time, the
contact form present and usable, the planner still opening from the card, 0
exceptions.

## The card-first page was still selling Thailand

Most of what this asked for already existed. The device tier is decided in
the first inline script, before a single element is parsed, from
`(hover: none) and (pointer: coarse)` -- which catches phones and iPads even
under iPadOS's desktop user agent -- with a width query and a narrow UA check
only as fallbacks, and `?view=cards` / `?view=map` to force either. On that
tier `html.gz-simple` builds no map at all: measured on a phone, `__gezMap`
is undefined, there are 0 country paths, 0 dioramas, the terrain canvas is
never sized, the heap is 2MB against the desktop's 22MB and the DOM is 1119
nodes against 5603. The cinematic is not hidden there, it is never created.

What was broken was which cards the page offered. `body.guided-only` is set
from the camera, and the camera does not run on the card-first page -- so the
rules that take Thailand out of the active interface never applied there, and
a phone was still being offered Phuket & Bangkok with no Netherlands card
anywhere. The flag is now also set from the planner's own init, which is the
one script that runs on every device.

The Netherlands card is Thailand's card. Same `.landing-preview.tour-card`
shell, same media block, badge, tier, title, meta lines and hint, same
`tour-card__availability`, and it opens the same planner the map's package
card opens -- one planner, one `PLAN`. Two things had to be learnt from the
existing design rather than assumed:

- On the card-first page the shell renders the TIER large and the title
  small (Thailand reads "Gezgin Tarzı" big over "Phuket & Bangkok"), so the
  place name takes the large slot.
- The card is a GRID on phones: media and body both at `grid-area: 1 / 1`,
  so the type overlays the photograph. My first version forced
  `display: flex` to make the card visible, which collapsed the media to
  0x476 and rendered a dark rectangle with no picture in it. Nothing forces
  a display now; the hide rule simply spares `[data-package]`.

Desktop is untouched: `#landing` is still hidden on the cinematic page, so
the new card never appears there, and the map still builds its 241 paths.

Measured: phone 390 and 430 single column, tablet 834 portrait and 1112
landscape two columns, no horizontal overflow at any width, the planner
opening on tap and all four steps reachable on every one. Three reloads on a
phone: p95 17.3-17.5ms, heap flat at 2MB, 0 exceptions.

## The calendar that opened itself

Two things compounding, both mine:

`plannerOpen()` focused `#tripStartDate` sixty milliseconds after the sheet
appeared -- a dialog has to take focus or the keyboard is left behind the
scrim, and the arrival date seemed the obvious place. And `.date-input`
carried a `focus` listener that called `showPicker()`, identical to its click
listener. So the calendar came up the instant the planner opened, over a form
nobody had touched.

The focus listener was the deeper fault. **Focus is not intent.** It arrives
from a programmatic `.focus()`, from Tab, and from the planner's own
validation when it sends the reader back to a field it has just complained
about -- and every one of those popped the native calendar. It is gone. A
click is intent, and the two click handlers already covered both ways of
expressing it: the input itself, and anywhere else in its `.date-field`
(the label and the padding around it). Keyboard users are not stranded,
because a focused native date input opens its own picker on Space, Enter or
Alt+Down without any help from us.

The dialog still takes focus; it goes to the sheet (`tabindex="-1"`, no
focus ring), which opens nothing.

Verified by instrumenting `showPicker()` itself, so every call is counted
whoever made it. Opening the planner, clicking the heading, the header, the
footer, switching all four steps, focusing a text field, programmatic focus
on the arrival input, and closing and reopening: **zero calls**. Clicking the
arrival field, its label area, or the departure field: exactly one call, for
that field only. Dates still compute (5 days, 5 itinerary rows) and survive
close and reopen. Same results on a phone.

## The dark coast was the spotlight

Measured rather than guessed, and it was not a texture edge, a mask
misalignment or a shadow. The `th-spot` mask is exactly right: the cut path
is byte-identical to the country's own path, same bbox to the pixel. What
the wash does is what it was built to do -- dim everything that is NOT the
destination -- and at 0.38 that step was enormous: inside the Netherlands
143,133,99 with the wash on or off, and the land around it 132,148,136 down
to 75,90,87. A 43% drop at the border, which is the muddy edge along the
coast and across into Germany and Belgium.

0.38 -> 0.16. The country is still the brighter one, and what actually says
which country it is -- the `.is-destination` stroke -- is untouched.

## Pale land, and where the paleness actually lived

`html.map-illustrated body.th-deep #world-map path.country.is-destination`
set `fill: #ecd0ae`, a pale sand, and because that overrides the country's
atlas tint the destination was the palest land on screen. Raising the tint
opacity made it paler still, which is how it was found. Destination and
province fills are now `#b3a569`, the same family taken toward the olive the
terrain photograph underneath actually is, and the atlas tint over the photo
goes 0.22 -> 0.30.

A filter on the terrain canvas was tried first and rejected on measurement:
it moved Germany (120 -> 114) and not the Netherlands (130 -> 130), because
inside the country it is the vector fills that are painting, not the canvas.

## Rivers had to come up, not down

The first attempt deepened them to #4a7f96 and measured **worse** than what
it replaced -- 1.03:1 against 1.20:1 -- because the land had just been
deepened too and the two met in the middle. Against the richer olive the
water has to be lighter. `#9bbccb` at 1.3px measures **1.49:1**, a 24% gain,
and is still a hairline in a muted atlas blue.

## Labels

A stroke was added here first and taken straight back out: a soft outline is
still an outline, and it is the black-outline/white-fill look that was
deliberately removed two rounds ago. What is there now is `text-shadow` --
offset, blurred, no ring around the letterform.

Honestly: the shadow does not move the measured glyph-against-land contrast
(3.30:1 with it, 3.36:1 without -- the metric compares the brightest glyph
pixels to the land and cannot see edge separation). What does move is size:
the close-up ramp goes from +0.9px to +2.6px, so these names are 12.2px when
the camera is in a country instead of 10.5px. All seven Dutch labels now
measure 3.09-4.01:1 against the land they sit on, median 3.43, with 0
collisions.

## Fenerbahce

Checkpoint commit `153954b1d265cf680d238499ba2650500455e895`, reachable as
the annotated tag `Fenerbahce` and the branch `fenerbahce-checkpoint`.

Built with `write-tree` / `commit-tree` so the working tree and HEAD were
never touched and the index was restored immediately afterwards -- verified
by checksum before and after. It holds all twelve files including the
previously untracked `tools/perf-check.mjs`, and `git show Fenerbahce:index.html`
is byte-identical to the live file. Nothing was pushed.

The branch is deliberately `fenerbahce-checkpoint` rather than `fenerbahce`:
macOS's case-insensitive filesystem made a `fenerbahce` branch ambiguous with
the `Fenerbahce` tag, and `git rev-parse fenerbahce` resolved to the tag
object instead of the commit. A checkpoint you cannot name unambiguously is
not a checkpoint.

## Two coastlines, and the crude one was drawing the edge

The close-up's geographic foundation is already vector -- Natural Earth plus
geoBoundaries, through d3-geo and topojson -- so the question was not whether
to add a mapping framework but which of the vectors already in the file was
drawing the coast. Counted:

| layer | source | vertices |
|---|---|---|
| `land` (the coastline) | Natural Earth 10m admin-0 | **791** |
| provinces | geoBoundaries ADM1 | 13,996 |
| neighbours | Natural Earth 10m | 10,668 |
| rivers | Natural Earth 10m | 2,540 |

Natural Earth 10m's entire Netherlands is **854 raw vertices**, 593 of them
in the mainland ring -- fetched and counted, not assumed -- so the 791 we
ship is essentially all of it and finer simplification cannot help. The
cached geoBoundaries ADM1 for the same country holds **135,610**.

`upgradeCountryGeometry()` feeds that 791-vertex outline to the country path,
and the province layer draws the same coast beside it at sixteen times the
resolution. Two coastlines, two datasets, a few pixels apart, with the
destination's own fill showing in the gap: that is the pale misregistered rim
around every Zeeland island and along the Wadden, and it is what reads as
muddy at the border.

At `body.th-deep` the crude one stops painting -- no fill, no stroke. It
still exists as the spotlight's cut path, the camera's framing bbox and the
hit test's geometry, none of which this touches; it simply stops drawing an
edge that the detailed geometry disagrees with. Before the camera arrives it
keeps its normal fill and outline, which is what identifies it from the
world view.

## Why none of the map changes showed

Hide `#world-map-terrain` at the Netherlands close-up and almost nothing is
left: a few pale flat tints and the labels. That is the whole answer. **The
map's appearance is a satellite photograph**; the vector layers are a wash
over it at 0.3 alpha. Every change made in the preceding rounds -- the
spotlight wash, the destination fill, the atlas tint opacity, the river
colour -- adjusted things painted ON the photograph, or the photograph's own
tone. None of them could change what the map looks like, because none of
them is the map.

Resolution is not the problem and never was. At the close-up the terrain
canvas is 3744x2340 for 13.99 degrees across 2880 device pixels; the tile
ships 240 px/deg and the screen asks for 206. Nothing is being stretched.
BMNG at ~500 m/px is simply a soft, low-contrast photograph, and no recolour
turns a photograph into an engraved atlas.

So the redesign is real work: the vectors have to BECOME the map and the
photograph has to drop back to subtle relief.

### What that runs into

Tried, at the close-up, with the vector fills raised to 0.62-0.70 and the
photograph pulled back:

- `mix-blend-mode: multiply` on the terrain canvas exposes a hard rectangle:
  the close-up tile's own extent (bounds -5.5..11.5, 48..56).
- Without the blend the rectangle is still there once the vectors carry the
  land, because the close-up tile and the world tile are tone-matched for
  being *under* a wash, not for being the quiet partner of a strong vector
  fill.
- The province fills at that strength read as one flat yellow shape: the
  twelve atlas tints were chosen to tint a photograph, not to be the land.

None of that is a reason the direction is wrong. It is a list of the things
that have to be solved for it to work: a feathered or clipped tile edge that
does not read as a box, a palette built for flat fills rather than tinting,
water drawn as real polygons rather than left to the background gradient,
and relief re-derived from the photograph (luminance only) instead of the
photograph being the colour.

**This is not implemented.** The experiments above were injected at runtime
and nothing from them was written to the file.
