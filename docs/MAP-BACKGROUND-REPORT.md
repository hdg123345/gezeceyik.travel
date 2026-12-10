# Gezeceyik — the old map in the bottom-left: found, fixed, verified

**Status: fixed.** Reproduced first, then fixed, then re-verified against the
same test run. The pre-fix file scores **FAIL**, the current file **PASS**, on
an identical automated matrix.

---

## 1. Root cause

**It was never a second map.** There is one renderer: a single 2D canvas,
`#world-map-terrain`, and **zero WebGL contexts** — reconfirmed in this run and
unchanged by the fix.

What you were seeing in the bottom-left is the **homepage world view's own
decoration, magnified by the camera and left switched on far too long.**

Two SVG layers draw it:

| layer | what it draws |
|---|---|
| `svg.gfx-landmarks` | the illustrated landmark scenes (the lion, the mask, the mosque, the towers) |
| `#flight-path-svg` | the 25 world city names — MARAKEŞ, LAGOS, NAIROBI … |

Both **ride the camera transform**, so when the camera zooms, they are scaled
with it. They are meant to fade out as the flight leaves the world view. One
line in `renderBody` did that fade:

```js
const overlayFade = 1 - smooth(clamp01((camGeo - 0.08) / 0.22));
```

`camGeo` is the camera's **linear progress**, 0→1. The zoom along that progress
is **heavily front-loaded**. Measured on the Netherlands flight:

| camGeo | 0.002 | 0.061 | 0.081 | 0.147 | 0.202 | 0.255 | 0.333 |
|---|---|---|---|---|---|---|---|
| **z** | 1.09 | 3.89 | **4.80** | 7.66 | 9.92 | 11.99 | 14.75 |

So the fade **had not even started** until the camera was already at **z 4.8**,
and did not finish until **z ≈ 13**. Through that whole stretch the world
decoration was still being painted — at up to **13× its drawn size**.

Measured, pre-fix, in the bottom-left quadrant:

- Netherlands: `<text>` **"Marakeş" at 289×58 px, opacity 1.00, at z 4.8** —
  against its native **102×12 px**. Landmark icons still at **opacity 0.78 at
  z 7.66**.
- Thailand: **"Nairobi" at 155×35 px, opacity 0.77, at z 2.85**; "Lagos" and the
  lion and mask scenes alongside it.

That is the "previous map design, lagged and incorrectly composited". It is
soft because it is a vector overlay blown up several times over, and it sits in
the bottom-left because Marrakesh and West Africa are down-left of both
Amsterdam and the Bangkok flight path. It lasts roughly **350 ms**, which is why
it reads as a flash or a lag rather than a steady second map.

### Confirmed vs. hypothesis

| | |
|---|---|
| **Confirmed** (measured at runtime, both countries) | The two overlays above, painting magnified in the bottom-left, driven by the `camGeo` fade window. |
| **Ruled out — stale canvas / redraw lag** | Re-ran the flight with `?redraw=60` instead of the default 200 ms. The magnified "MARAKEŞ" was still there. Not a cadence artefact. |
| **Ruled out — second renderer / duplicate map** | 1 canvas, 0 WebGL contexts, before and after, on every destination. |
| **Ruled out — tile coverage gap** | The low-difference cells in the bottom-left are the English Channel (sea, identical in both runs) and the opaque tour-card column. |
| **Not involved** | `#world-map-labels`, the third label layer. Probed across both flights: it never paints into the bottom-left quadrant. Left untouched. |

---

## 2. Files and components responsible

One file — `index.html`, the whole site — and one function: `renderBody`, the
per-frame camera driver. The two overlay elements are `svg.gfx-landmarks` and
`#flight-path-svg`; both are driven from the same `forEach`, so the defect had
a single origin and a single fix.

## 3. Obsolete code removed

**Nothing was deleted, and nothing should have been.** The investigation found
no dead renderer, no legacy map, no orphaned component. Both overlays are the
**current homepage design** — the illustrated landmarks and city names you see
on the world view — and deleting them would have removed working design.

What was obsolete was the **fade driver**: a window expressed in linear camera
progress, in a camera whose zoom is not linear. That expression was replaced,
not masked. No `display:none`, no `opacity:0` patch, no extra overlay, no
z-index workaround, no new layer.

## 4. Files modified

`index.html` — two edits in `renderBody`:

```js
// hoisted, so the magnification has a name and one source
const mag = want && want.z > 0 ? want.z : 1;
setVar("--mag", mag.toFixed(2));

// fade on the magnification these layers actually suffer, not on linear progress
const overlayFade = 1 - smooth(clamp01(mag - 1));
```

The overlays now fade out between **z 1 and z 2** and are fully gone by 2×,
while they still look like themselves. It remains a pure function of the view,
so it unwinds by itself on the way back out, exactly as before.

`--mag` is unchanged in value; it was already computing this same expression
inline, so the hoist removes a duplicate rather than adding anything.

## 5. Remaining references

None stale. `#flight-path-svg` keeps its historical id — it holds only the 25
city `<text>` labels, no flight path and no animation, so nothing was lost by
fading it earlier. `#world-map-labels` is driven separately and was verified
clean. `--mag` has the same meaning and value as before.

## 6. Tests performed, and the actual results

Every number below is from an automated run against the live dev server at
1440×900, headless Chrome with GPU. The **same script** was run against the
pre-fix file to prove the bug was real and is now gone.

### The bug, reproduced and removed

| flight | pre-fix | post-fix |
|---|---|---|
| homepage → Netherlands | **"Marakeş" 267×53 px, opacity 1.00, z 4.44** | none |
| homepage → Thailand | **"Nairobi" 155×35 px, opacity 0.77, z 2.85** | none |
| Thailand → homepage → Netherlands | **"Marakeş" 276×55 px, opacity 1.00, z 4.59** | none |
| | **FAIL** | **PASS** |

Criterion: any element of either overlay painting in the bottom-left quadrant
while the camera is magnified 2.2× or more. Post-fix the largest sighting at
*any* zoom is 179×21 px at **opacity 0.15, z 1.76** (Netherlands) and 161×19 px
at **opacity 0.38, z 1.58** (Thailand) — the overlay leaving normally, at near
native size.

### The rest of the matrix

| test | result |
|---|---|
| Netherlands → homepage → Thailand | clean |
| Thailand → homepage → Netherlands | clean |
| repeated scrolling, 3 cycles × 6 positions, in-country | 0 bad frames (also clean pre-fix — the defect was flight-only) |
| refresh while on Netherlands, and on Thailand | clean |
| resize in-country: 1280×800, 1680×1050, 1024×768, 1440×900 | 0 elements at every size |
| **all destinations** — Thailand, Netherlands, China | **3/3 clean**, flight and at rest |
| console errors | **0** |
| renderers | **1 canvas (`#world-map-terrain`), 0 WebGL contexts**, 114 animations — identical before and after |

### Nothing else moved

- **Resting appearance unchanged.** Netherlands arrival **SSIM 0.99999**,
  Thailand arrival **SSIM 0.99975** against the pre-fix build.
- **Homepage unchanged.** 88 overlay elements in the bottom-left, biggest
  102×12 px at **opacity 1.00** — reported identically by both builds. At z 1
  the new expression evaluates to exactly 1, as the old one did, so the world
  view cannot be affected.
- **Camera timeline intact.** The 7-state sweep returns values identical to the
  recorded baseline: country `z 8, tx -2909.3000976562503, ty -221.2499542236328`,
  contact identical to it, home-from-contact back to `z 1 / at-world`, contact
  with no country at `z 1`. 0 errors.
- Map, country designs, zoom transitions, cards, navigation, modals, typography
  and enquiry flow: untouched. No asset deleted.

### Visual proof, at matched zoom

Screencast frames from the two builds, paired at near-identical zoom, bottom-left
quadrant:

- Thailand, **z 2.63 vs 2.68** — before: lion, mask, oil-drum and tower icons
  plus "LAGOS" and "NAIROBI" over blurred Africa. After: clean terrain.
- Netherlands, **z 4.49 vs 4.87** — before: the Marrakesh minaret floating over
  the Atlantic, "MARAKEŞ" and "BA…" magnified, amphorae below. After: just the
  Moroccan coast and the Canaries.
