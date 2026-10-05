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
