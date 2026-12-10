# Gezeceyik — codebase cleanup and simplification

**Safety checkpoint: tag `checkpoint-before-simplification` (7259d88).** Created
with `write-tree`/`commit-tree` against a throwaway `GIT_INDEX_FILE`, so the
working tree, HEAD and the real index were never touched — verified before and
after. Everything removed below is recoverable from it.

---

## 1. What actually made the codebase complicated

Less than the brief assumes, and I should say so plainly rather than invent
findings. I measured instead of guessing:

| Thing the brief expected | What is actually there |
|---|---|
| React state / effects / unmounting | **No React.** 0 references |
| Three.js, R3F, WebGL contexts | **None.** 0 WebGL contexts at runtime |
| GSAP, ScrollTrigger, Lenis | **None.** 0 references |
| Multiple map renderers | **One** 2D canvas, `#world-map-terrain` |
| Duplicate CSS selectors | **1,239 unique of 1,575.** The "repeats" are keyframe stops (`0%`, `100%`, `from`, `to`) |
| Dead code | **0 dead functions of 306.** 1 dead `@keyframes` |
| Unnecessary dependencies | **2 declared, both used** (`nodemailer`, `dotenv`) |
| Listeners without cleanup | 119 add / 2 remove — **correct here**: nothing unmounts, and listener counts were measured flat at 260 across navigation cycles |

The real complexity I did find and remove was **around** the code, not in it: a
second map engine kept in-tree, 382 MB of build caches, my own debug output, and
eight markdown files in the project root.

One number is worth stating because it looks like bloat and is not: **35 % of the
CSS and 28 % of the JS are comments** — 346 kB of them. In this codebase those
comments record why each fix is shaped the way it is. Stripping them would make
the file smaller and the project less maintainable, which is the opposite of the
brief's goal, so I left every one.

A caveat on dead-code scanning here: a JS-only scan flags 18 functions as
unreferenced. All 18 are live — 17 are **named IIFEs** (`(function initCityMarkers(){…})()`)
and `handleSubmit` is called from an `onsubmit=` HTML attribute. Any future scan
has to read the markup too.

## 2. Major bugs, and their root causes

All three found this session had the **same shape**: a layer belonging to the
*current* design, driven by the wrong variable. None was legacy code.

| Bug | Root cause | Fix |
|---|---|---|
| World map flew back in on scroll to contact | Camera rode `camViewOf`, which folds `0→1→0` | `camGeoOf`, which goes `0→1` and holds |
| China permanently showed two blended raster levels | `tileBlend` used a fixed `TILE_IN 3.0 / TILE_FULL 7.0` window while China lands at zoom 5.3 | Scale the window to each country's landing zoom |
| Magnified "MARAKEŞ"/"NAIROBI" and landmark art in the bottom-left during transitions | `overlayFade` ramped on **linear** camera progress (`camGeo` 0.08→0.30) while the zoom is front-loaded — camGeo 0.08 is already z 4.8 | Fade on `want.z`, the actual magnification: `1 - smooth(clamp01(mag - 1))` |

**The lesson, now in the code comments: camera progress is not camera zoom.**
Anything that must disappear *because it is being magnified* has to ramp on
`want.z`, never on `camP`/`camGeo`.

## 3. Components rewritten

**None.** No component met the bar for a rewrite. Each bug had a single-line
root cause in a shared driver, which is a smaller and safer change than replacing
a working component — and the brief's own rule is to keep working components.

## 4. Components consolidated

- **One map implementation.** `map2/` — a complete WebGL2 + baked-atlas engine —
  was removed on your call, so there is now exactly one renderer in the tree.
  It was already inert at runtime (gated on `?map2=1`, never persisted, zero
  bytes fetched without it), so this is a source-tree consolidation, not a
  runtime change. Its measurements and the reasoning behind it are preserved in
  `docs/MAP-ENGINE-V2.md`, which now carries a removal note and the exact
  recovery command.
- **Documentation.** Seven markdown files moved from the project root into
  `docs/`. `README.md` link and `.vercelignore` updated to match.

## 5. Files and dependencies removed

| Removed | Size | Why it was safe |
|---|---|---|
| `map2/`, `map2.html`, `illustrated-world.png`, `tools/make-illustrated-world.mjs` | ~520 kB | Inert second engine; `illustrated-world.png` was used **only** by `map2/countries.js`, and that tool existed only to generate it |
| `.bmng-cache` | 280 MB | NASA Blue Marble source tiles. Gitignored, vercelignored, never reaches the browser; `tools/make-country-tile.mjs` re-downloads on demand |
| `.ne-cache` | 102 MB | Natural Earth geojson sources, same story |
| `debug-evidence/` | 9.4 MB | My own screenshots from this session's investigations |
| 5 one-off probes in `tools/` | — | `dead-ui`, `deep-debug`, `ghost-frames`, `ghost-hunt`, `map-audit` — written this session for specific investigations |
| `@keyframes gentlePulse` | 11 lines | The only genuinely dead CSS rule in the file. Note `gentlePulseWorld` is a **different**, live keyframe |
| `?map2=1` mount block in `index.html` | 9 lines | Would 404 after the engine was removed |

**No dependency was removed** — `nodemailer` powers `api/booking.js` (deployed)
and `dotenv` powers `server.js`/`test-email.js` (local only). Both are used.
Nothing was upgraded.

## 6. How much simpler

| | before | after |
|---|---|---|
| project on disk | **484 MB** | **92 MB** |
| files (non-ignored) | 79 | 68 |
| map implementations | 2 | **1** |
| markdown files in root | 8 | 1 |
| `index.html` | 1,321,870 B | 1,321,235 B |
| dead CSS rules | 1 | 0 |

The served page barely moved, and that is the honest result: **the bloat was in
the project tree, not in the page.**

## 7. Performance

**I did not measure a performance change, and I am not going to claim one.**

Nothing in the hot path was touched. The only changes to the served bytes are a
dead keyframe and an inert script gate — 635 bytes — neither of which executes
during rendering. There is no mechanism by which this would change frame timing.

A clean measurement is also not available right now: **League of Legends is
running at roughly 245 % CPU across its processes**, and this machine has already
produced misleading numbers under load. I also found and killed **7 leaked
headless Chrome processes** left by my own probes. Say the word when the machine
is idle and I will run the paired before/after.

For reference, the baselines measured earlier this session (same machine, same
page): enter-country p50 16.7 ms / p95 20.2–21.3 ms, scroll p50 16.7 ms /
p95 18.7–19.2 ms.

## 8. Tests performed

Automated, against the live dev server, headless Chrome with GPU, **after** every
deletion:

| Test | Result |
|---|---|
| Runtime inventory | **1 canvas (2d), 0 WebGL contexts**, map2 not loaded, no service worker, storage empty, 114 animations, 0 errors |
| 7-state transition sweep | All states return the **exact** recorded baseline (`z 8, tx -2909.3000976562503, ty -221.2499542236328`), 0 errors |
| Homepage, 6 scroll positions (all sections) | clean |
| Netherlands / Thailand / China: transition, at rest, scroll down, scroll up, return | clean, all three |
| Repeated navigation, 3 rounds NL ↔ TH | clean |
| Idle park / wake / visibilitychange | clean |
| Reload, direct URL `?map=illustrated` | clean |
| Resize 1280×800, 1920×1080, 1024×768, 1440×900 | clean |
| Mobile 375×812 (`gz-simple gz-phone`) | clean |
| Page serves and parses | HTTP 200, 10/10 script tags, 2/2 style tags balanced |
| **Remnant sightings of the "old" map** | **0** |

The whole matrix was run **twice** — once before the deletions and once after —
and the two logs are **identical on every measured line**: same states, same
zoom values, same overlay counts, same `html` classes, 0 errors both times. That
is the proof that removing 392 MB and a second map engine changed nothing about
the running site.

## 9. What remains unresolved

1. **`sharp` is undeclared.** It is installed and used by
   `tools/make-country-tile.mjs`, but is not in `package.json`, so `npm ci` on a
   clean machine cannot run that tool. I deliberately did **not** add it:
   Vercel's `installCommand` is `npm install`, so declaring it would pull a
   ~30 MB native binary into every deploy for a tool `.vercelignore` excludes.
   The clean fix is `devDependencies` **plus** `npm install --omit=dev`, which
   touches deploy config I cannot test from here.
2. **z-index reaches 11050** across 28 distinct values. Ugly, but the stacking
   order is documented and load-bearing; renumbering it is a visual-regression
   risk with no bug attached, so I left it.
3. **Performance not re-measured** — see §7.
4. **Nothing is committed.** All of this is in the working tree, with the
   checkpoint tag as the recovery point.
5. **A premise mismatch worth settling.** There is no previous colourful-map
   design in the project. The colourful illustrated map **is** the current one:
   `world-terrain-map.jpg` is NASA imagery with a tint-and-vector treatment, and
   "satellite" is the alternative treatment of the *same single renderer*. The
   genuinely old assets — `world-map-detailed.jpg`, `thailand-terrain.jpg`,
   `thailand.png`, `bali/barcelona/cambodia/vietnam.jpg` — were deleted long
   before this session and survive only in git history, with no dangling
   references and no mechanism that can restore them.

## Final folder structure

```
gezeceyik/
├── index.html              the site: 1 file, 10 <script>, 2 <style>
├── server.js               local dev server (fs.readFile only)
├── package.json            nodemailer (prod) + dotenv (dev)
├── vercel.json             headers + /api rewrite
├── coming-soon.html        gate page, used by the main branch
├── nav-debug.js            opt-in ?debug=nav helper
├── api/
│   └── booking.js          the one serverless function
├── maps/                   10 generated map data files
├── docs/                   8 markdown records (excluded from deploy)
├── tools/                  8 generators and checkers (excluded from deploy)
└── *.jpg / *.avif / *.svg  card art, world texture, favicon, og image
```

Build caches (`.bmng-cache`, `.ne-cache`) are gone and will be recreated by the
tools on demand; both remain in `.gitignore` and `.vercelignore`.
