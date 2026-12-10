# The old design showing behind the country sections

2026-12-04. Reproduced, traced, fixed, and verified against the running page.

---

## What it actually was

**Nothing was left mounted by mistake.** There is no second design in the file,
no duplicate map canvas, no legacy section painting behind the new one. I
checked, and all of the usual suspects came back empty:

| Suspect from the brief | Finding |
|---|---|
| Duplicate map canvases | **One** canvas in the whole document, `#world-map-terrain` |
| A second map engine | `map2/` exists but is **inert** without `?map2=1` — no fetch, no module |
| Old hero / previous sections | None. Every element that paints belongs to the current design |
| GSAP / ScrollTrigger timelines | **Zero.** No GSAP, no ScrollTrigger, no ScrollSmoother, no Lenis |
| Three.js scenes | **Zero.** All 65 matches for "three" are the English word in comments |
| React components still mounted | **Zero.** No React in this project |
| The 51 kB editorial redesign | Exists nowhere in the checkout, on any branch |

The world map was not a leftover. **It was being flown back deliberately.**

## Why it was visible

The camera runs on one scalar, `camP`: `0` world → `1` the chosen country →
`2` contact. A single function turned that into a camera position:

```js
function camViewOf(p) {
  if (!countryEntered) return 0;
  return p <= 1 ? clamp01(p) : clamp01(2 - p);   // <- folds back to 0
}
```

The fold is on purpose, and `renderBody` says so in as many words:

> *"The camera runs 0 → 1 → 0 while the master progress runs 0 → 1 → 2, so the
> journey out to Thailand is flown in reverse on the way to contact … Contact
> therefore ends on the same full world map the reader started from."*

So picking Thailand and scrolling down flew the camera **back out to the full
world view** underneath the contact section. The homepage's landmark
illustrations and flight path faded back in on the same ramp, because
`overlayFade` was keyed to the same value. From the reader's seat the homepage
reassembled itself behind the section they had just scrolled into — which is
exactly what got reported as the old design showing through.

It was reversibility that caused it: folding one number is what let the route,
the cards and the highlight unwind for free on the way back. The camera was
along for the ride.

## The fix

The camera gets its own progress, which does **not** fold:

```js
function camGeoOf(p) {
  if (!countryEntered) return 0;
  return p <= 1 ? clamp01(p) : 1;     // out to the country, then held
}
```

Then the two concerns are split by what they mean, not by when they happen:

**Follows the camera** (`camGeo`) — everything that means *"we are zoomed into a
country"*: the map transform, `--geo` (the geographic detail layers, which must
stay or the country would render coarse at zoom 8), `--th-dim` / `--th-boost` /
`--th-lift`, `body.th-deep`, `body.th-zooming`, and `overlayFade` — that last
one is what stops the homepage landmarks and the flight path fading back in.

**Keeps the fold** (`camView`) — the two things that would collide with the
contact panel, so they still retract exactly as before: the route's opacity and
layout, and `body.th-revealed`, which drives the left-hand tour column.

Holding is symmetric, so the leg is still exactly reversible — that property was
the reason for the original design and it is preserved.

### Files changed

| File | Change |
|---|---|
| `index.html` | Added `camGeoOf()`; `renderBody` now reads it for the transform, `--geo`, the three highlight vars, `th-deep`, `th-zooming` and `overlayFade`; the forced redraw in the resize path uses it too |

That is the whole change: one new 4-line function and seven call sites moved
onto it. **Nothing was deleted, no CSS was removed, no component was unmounted**
— because nothing obsolete was found to remove. Removing markup here would have
damaged the current design, which is what the brief asked me not to do.

---

## How it was traced

Resting points were no use — every one of them renders a coherent design. So I
filmed the transitions at ~8 fps and asked the page, on every frame, what was
actually painting, with ancestor opacity and clipping accounted for.

> A note on method, because it changed the answer. My first probe read each
> element's **own** `opacity` and reported all five tour cards as painting on
> the homepage, where the screenshot plainly shows none. An element can be
> fully opaque inside an invisible parent. The corrected probe uses
> `checkVisibility({opacityProperty:true, …})` plus a cumulative walk up the
> ancestor chain, and it then agreed with the pixels: the cards fade
> `0.46 → 0.92 → 1.00` across frames 7–9 and are absent before that.

The film made the cause plain. Scrolling down from Thailand, the body classes
came off one at a time — `th-revealed`, then `th-deep`, then `th-zooming` —
while `nav.country` still read `"thailand"`. The country was being dismantled
underneath a section that had not finished arriving.

## Verification — on the running page, not the build

**Camera held, and still reversible.** The reported view is now identical at the
country and at contact, and identical again on the way back:

```
world     z 1  tx     0.0  ty    0.0
country   z 8  tx -2909.3  ty -221.2
contact   z 8  tx -2909.3  ty -221.2     <- was z 1, the full world map
back      z 8  tx -2909.3  ty -221.2
```

**The full §6 sequence**, each step read off the live page:

| step | state | camera | body classes | errors |
|---|---|---|---|---|
| load | WORLD | z 1 | `at-world` | 0 |
| into Thailand | COUNTRY | z 8 | `th-zooming th-deep th-revealed` | 0 |
| scroll to contact | CONTACT | **z 8 held** | `th-zooming th-deep form-active` | 0 |
| open modal | CONTACT | z 8 unchanged | unchanged | 0 |
| close modal | CONTACT | z 8 unchanged | unchanged | 0 |
| home from contact | WORLD | z 1 | `at-world`, country cleared | 0 |
| contact, no country | CONTACT | z 1 | `form-active` | 0 |

`th-revealed` drops at contact, which is the tour column retracting on purpose
so it clears the form. The last row is correct rather than a regression: with no
country chosen there is nothing to hold, so the world map is the right backdrop.

**Transition suite:** all 23 checks pass — every country in and out, country to
country, a flight reversed mid-air, slow/fast/repeated scrolling in both
directions, modal open and close. Layer counts flat: 1 canvas, 86 SVGs, 3541
paths, 114 animations, before and after.

**Phone and narrow layouts are untouched, structurally.** Below 760px
`dormant()` turns the cinematic off and `window.__gezNav` does not exist at all
— the camera engine never initialises. Re-ran the whole sequence at 390×844:
native scrolling, `th-noanim guided-only`, zero errors. This change cannot reach
that layout.

**Performance: no measurable cost.** Paired and interleaved (before, after,
before, after) so the machine's background load hits both arms equally — it had
to, because loadavg sat at 5.3–5.7 throughout and absolute numbers are inflated:

| leg | p95 before | p95 after | max before | max after | >33ms before | >33ms after |
|---|---|---|---|---|---|---|
| enter Thailand | 20.3 / 20.2 | 21.3 / 20.6 | 180.8 / 179.8 | 182.6 / 181.0 | 9 / 9 | 9 / 9 |
| scroll down | 18.8 / 19.2 | 18.8 / 18.9 | 41.0 / 41.4 | 39.4 / 38.1 | 1 / 1 | 2 / 1 |
| scroll up | 19.1 / 19.2 | 18.7 / 19.1 | 21.8 / 21.5 | 22.6 / 23.8 | 0 / 0 | 0 / 0 |

Everything is inside noise. That matches what the change does: a held camera
re-projects the map **less** than one flying back out to world scale, so there
was no reason to expect a cost and none appeared.

---

## The seven answers

**1. Which old components were responsible.** None. No obsolete component
exists. The world map is the current design's own map layer, flown back to
world scale on purpose by `camViewOf`.

**2. Which files contained the obsolete design.** None. One file, `index.html`.
`map2/` and `map2.html` are a second map engine but are inert without `?map2=1`.
`coming-soon.html` is unreferenced from the site.

**3. Why the old design was visible during scrolling.** `camViewOf` folded
`0 → 1 → 0` across a timeline running `0 → 1 → 2`, so the contact leg flew the
camera back to the full world view and faded the homepage landmark overlays
back in. Deliberate, documented, and reversible — and it read as the old page
returning.

**4. What was removed.** Nothing. Nothing obsolete was found to remove, and
removing live markup would have damaged the current design.

**5. Which animations or CSS rules were cleaned up.** None removed. Seven call
sites were moved from the folding value to a held one. No CSS was deleted.
There are no GSAP or ScrollTrigger instances to clean up — the project has
none, nor Lenis, React or Three.js. Motion here is CSS keyframes, 15
`requestAnimationFrame` sites and 9 IntersectionObservers; no `setInterval`.

**6. Whether any old components are intentionally retained.** Three, all
deliberate: `map2/` behind `?map2=1` (a measured WebGL2 engine kept for a future
decision), `html.gz-simple` — the card-first layout every touch device and any
window under 760px gets, which is current design, not legacy — and
`coming-soon.html`, unreferenced.

**7. Whether the scroll sequence has been visually tested.** Yes. 22 resting
screenshots before the change, 22 after, plus six transitions filmed frame by
frame at both 1440×900 and 390×844, with the painted element stack recorded on
every frame. Screenshots are in `debug-evidence/`.

## One thing I did not change, for your call

**Country → country still passes through the world view**, because the camera
has to zoom out to cross the globe; the code joins the two halves at zoom 1 "so
the halves join without a seam". Flying Thailand → Netherlands therefore shows
the whole map for roughly a second. It is a transit rather than a resting
state, and `Current country zoom transitions` is on your do-not-damage list, so
I left it. If you want that covered too, say so — it would mean a cross-fade
between the two country views instead of a flight, which is a different
feel, not a bug fix.
