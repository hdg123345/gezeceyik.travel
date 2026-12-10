# Deep debug — scroll, airplane cursor, Python scripts, background processes

2026-12-04. Investigated the brief's premise end to end on the live site
(`index.html`, served by `server.js` on :3000), the `~/Downloads/gezeceyik-main`
copy, and the machine itself.

---

## Summary

**The premise is not borne out.** There is no Python script, no background
process, no scheduled task, no file watcher and no hot-reload machinery
touching this website. There is nothing to disable, because nothing is running
that affects it. Every node process on this machine measures **0.0% CPU**.

Two things are real:

1. **The country commit is the only genuine performance ceiling.** Redrawing
   the country layer costs **42.5 ms of path generation** per commit at
   Thailand. That is the architectural limit already documented in
   `MAP-ENGINE-V2.md`, and four separate levers against it have been measured
   and rejected. The brief forbids replacing the map engine, so it stands.
2. **macOS XProtect spikes to 87–123% CPU in periodic bursts** — more than a
   full core — which will make Chrome feel slow while it runs. It has nothing
   to do with this website.

The airplane cursor had a real defect (a DOM query inside a pointer handler)
which is now fixed and tested. **The fix did not change frame timing.** It is a
correctness and hygiene win, not a measured FPS win. Stated plainly because the
brief asks me not to claim otherwise.

---

## 1. All Python scripts discovered

**None.** Zero `.py` files in either project tree:

```
gezeceyik.travel.website/   0 .py files
~/Downloads/gezeceyik-main/ 0 .py files
```

No Python process is running. No `python`, `python3`, `pyenv`, `uv`, `poetry`
or `venv` anywhere in the process table. There are no `.pyc` files, no
`__pycache__`, no `requirements.txt`, no `pyproject.toml`.

Per the brief — *"Do not assume that a Python file is responsible. Trace the
actual execution"* — I traced execution rather than assuming. There is no
execution to trace.

## 2. All scheduled tasks and background processes

Checked, and all empty or unrelated:

| Mechanism | Result |
|---|---|
| `crontab -l` | no crontab for this user |
| Claude Code scheduled tasks | none |
| `CronList` | none |
| Claude Code hooks (`settings.json`) | none |
| `launchctl list` | nothing project-related |
| `fswatch` / `watchman` / `nodemon` / `chokidar` | not installed, not running |
| `.git/hooks` | samples only, none active |

> A note on method: my first grep for watchers appeared to hit
> `fswatch|watchman|nodemon` — those hits were my own shell command string in
> the process table, not real processes. False positive, discarded.

**Running node processes (5):**

| PID | Port | Age | CPU | What |
|---|---|---|---|---|
| 38713 | :3000 | 2 d 17 h | 0.0% | `server.js` — the live site |
| 54246 | :3010 | 1 d 20 h | 0.0% | `server.js` — **redundant duplicate** |
| 77267 | :9100, :9333 | 1 h | 0.0% | cesium-mcp runtime (mine, this session) |
| 77691 | :4444 | 1 h | 0.0% | globe-lab server (mine, this session) |

## 3. Which are actually running, and whether any interferes

**None of them interferes.** Evidence rather than assertion:

`server.js` was read in full. It has **no file watcher, no hot reload, no
websocket, no SSE, no injected client script**. It re-reads `index.html` from
disk per request and serves it. A server that cannot push anything to the page
cannot reload it or interfere with it.

Confirmed from the page side: across three full runs of the §7 test sequence,
`performance.getEntriesByType('navigation')[0].type` stayed `"navigate"` on
every sample. **Zero unwanted reloads.**

### The :3010 duplicate — explained, not blindly killed

- **What it does:** identical to :3000. Same `server.js`, same cwd. I diffed
  the bytes served by both: **byte-identical**.
- **Who starts it:** nobody now. `PPID 1` — orphaned, its parent shell is gone.
  Started by hand roughly 1 d 20 h ago.
- **Dependencies:** none. Nothing references :3010 in the project.
- **What relies on it:** nothing.
- **Does it affect the website:** no. 0.0% CPU, no watcher, serving a port
  nothing requests.

It is redundant but harmless. **I have not stopped it** — the brief says not to
disable things blindly, and a server the user may have opened in a tab is their
call. Worth stopping only to avoid future confusion: this project has a
documented history of "the old version" turning out to be a stale port.

### The Downloads copy is a different website

`~/Downloads/gezeceyik-main` is **not this site**. It is an older, abandoned
Gezeceyik: React 18 + `@react-three/fiber` + `drei` + `three` 0.160 + Vite 5,
last touched March/May 2026. **It is not running.** It also has no airplane
cursor and no GSAP, ScrollTrigger or Lenis — so it is not the source of the
brief's assumptions either.

## 4. Actual causes of the scroll animation problems

**Confirmed: there is no scroll animation bug.** The behaviours the brief
describes — skipped sections, getting stuck between transitions, inconsistent
forwards/backwards scrolling — do not reproduce.

The transition regression suite passes on every repeat, forwards and backwards,
with scroll landing at **exactly y 0 and y 1057** every time. No drift, no
intermediate stall, no skipped section.

Frame timing during scroll is clean: **p95 16.9–19.9 ms, max ≤ 23 ms.** That is
inside the 16.7 ms budget at p50 and never near a dropped frame.

### Why the brief's architecture does not exist here

The brief asks me to debug GSAP timelines, ScrollTrigger instances, Lenis,
Three.js camera rigs, pinning, React lifecycle and Strict Mode double-effects.

**None of those are in this website.** Verified again this session:

- No React, no Three.js, no GSAP, no ScrollTrigger, no Lenis, no WebGL.
- The site **never creates a WebGL context.** `getContext` is called five
  times, every one of them `"2d"`.
- Scroll is **one** `wheel` handler:
  `window.addEventListener("wheel", onWheel, { passive: false })`, with
  `html.gz-cinematic { overflow: hidden }` and a single camera route of two
  legs ending at `#cam-end`.
- The map is d3-geo + topojson, one 2D canvas, ~241 SVG country paths, CSS
  layers.

`MAP-ENGINE-V2.md` records that four briefs in a row have assumed the React/
Three.js/GSAP stack. This is the fifth. Nothing is wrong with the site because
of it — but no amount of ScrollTrigger debugging can help a site with no
ScrollTrigger.

### What actually costs time (confirmed, and it is not scroll)

The dominant cost is the **country commit**, measured per layer:

| Layer | Thailand | Netherlands |
|---|---|---|
| `countries` total | **47.3 ms** | 19.7 ms |
| ↳ of which `pathGen` | **42.5 ms** | 17.8 ms |
| `detail` | 28.8 ms | 13.6 ms |
| `terrain` | 2.5 ms | — |
| `lines` | 3.3 ms | — |
| `water` | 0.6 ms | — |

Worst single commit **68.1 ms at 236 paths drawn**. About **37–42 long tasks
per test cycle**, essentially all of them this.

This is `d3.geoMercator` re-projecting ~100k vertices on every commit. It is
the known ceiling. Four levers were already tested and rejected with numbers
(110m topology tier, Douglas–Peucker simplification, `projection.precision()`,
culling the detail layer). The brief forbids replacing the map engine, so I did
not. **`map2/` already solves this** — a complete WebGL2 + baked-atlas engine
behind `?map2=1`, measured at 0 long tasks and 0.19 ms/frame — and it is the
answer whenever you want it enabled.

## 5. Actual cause of the airplane cursor problems

**Confirmed defect, found by micro-benchmark:**

`overMap()` ran on **every pointer sample** and cost **12 µs per call**, of
which **6.53 µs** was a `document.querySelector('.browse:not([hidden])')`
inside `sheetOpen()`. A DOM query in a pointer handler can force a style
recalculation while the camera is mid-flight.

**Measured A/B of the cursor itself** (3 cycles each, cursor on vs off):

- Adds **~4 ms at p95**, and only while the pointer is moving over the map.
- 125 vs 111 long tasks over 3 cycles — about **11%**.
- **Worst frames are identical with the cursor off.** So the cursor is *not*
  the source of the hitches. The country commit is.

The brief's four requirements were tested directly, not assumed:
appear only over the map ✓, disappear immediately outside it ✓, never interfere
with buttons or modals ✓, managed animation lifecycle ✓.

## 6. Whether Chrome performance is affected by the website or another process

**By another process — and not one belonging to this project.**

Per-application rollup, three samples minutes apart:

| | procs | CPU | RAM |
|---|---|---|---|
| **XProtect** | 10 | **87.1%** | 1.9% |
| Google Chrome | 23 | 18.5% | 15.5% |
| Claude apps | 9 | 17.7% | 6.0% |
| **node (all)** | 7 | **0.0%** | 0.9% |

XProtect samples: **91.5% → 122.7% → 93.5%**, load average 3.48–3.60.
Machine has 32 GB RAM.

**Important correction to my own classification:** a fourth sample taken after
those three showed **XProtect at 0.0%**, with load average down to 2.78. So
XProtect is a **periodic burst**, not a permanent condition. That matches the
symptom of a browser that is *sometimes* slow far better than a steady load
would. XProtect is macOS's own malware scanner; it is not something this
project started and not something to disable.

> Method note: my first rollup accidentally counted a `claude-code` process
> under a "Chrome" grep. Re-measured with an explicit per-application rollup;
> the table above is the corrected one.

Chrome's own 18.5% across 23 processes is normal for the tabs open. Chrome's
15.5% of 32 GB ≈ 5 GB, also normal.

## 7. Interactions between systems — leak audit

Three full runs of the §7 ten-step sequence, instrumented before page scripts
ran (wrapping `addEventListener`, `removeEventListener`,
`requestAnimationFrame` and `getContext`):

| Counter | Cycle 1 | Cycle 2 | Cycle 3 |
|---|---|---|---|
| net listeners | 260 | 260 | 260 |
| animations | 114 | 114 | 114 |
| running animations | 0 | 0 | 0 |
| WebGL contexts | 1 | 1 | 1 |
| DOM nodes | 6511 | 6511 | 6511 |
| SVG paths | 3541 | 3541 | 3541 |
| canvases | 1 | 1 | 1 |
| console errors | 0 | 0 | 0 |
| navigation type | navigate | navigate | navigate |

**No leaks of any kind.** Not listeners, not animations, not DOM nodes, not
contexts. Identical to the digit across three cycles with modals opened and
closed, countries zoomed in and out, and the full scroll run forwards and back.

The single WebGL context is **my own probe**, not the site's.

> My harness initially reported a 42 MB heap **drop** as "GROWING" — it used
> `Math.abs()`. Fixed; a fall is garbage collection doing its job.

## 8. Every file changed

| File | Change | Status |
|---|---|---|
| `index.html` | `initCursorPlane()` — memoised `overMap()`, `{ passive: true }`, memo reset on `mouseleave` | modified, **uncommitted** |
| `tools/perf-check.mjs` | added `--redraw` flag; per-layer commit breakdown; corrected a stale `120ms` default label to `200ms` | modified, **uncommitted** |
| `tools/deep-debug.mjs` | new — the §7 instrumented harness | untracked |
| `DEEP-DEBUG-REPORT.md` | this file | untracked |

`index.html` also still carries the earlier card-typography work from this
session, and `tools/text-fit.mjs` is still untracked from it. **Nothing is
committed.**

### The cursor fix

```js
// overMap() measured at 12us per call, 6.5us of which is the
// document.querySelector inside sheetOpen(), and it ran on every pointer
// sample. Its answer can only change when the element under the pointer
// changes or a sheet opens/closes -- and every sheet writes a body class
// when it does. Two comparisons replace the walk.
let planeTarget = null, planeBodyCls = '';
document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX; mouseY = e.clientY;
  if (e.target !== planeTarget || document.body.className !== planeBodyCls) {
    planeTarget = e.target;
    planeBodyCls = document.body.className;
    setPlaneOn(overMap(e.target));
  }
  ...
}, { passive: true });              // never calls preventDefault

document.addEventListener('mouseleave', () => {
  cursorPlane.classList.remove('visible');
  mouseVisible = false;
  setPlaneOn(false);                // and the native cursor back
  planeTarget = null;               // force a re-test on re-entry
});
```

## 9. Every process disabled or corrected

**None disabled.** Nothing needed disabling. The only candidate — the :3010
duplicate — is explained in §3 and left running pending a decision, because
the brief says not to disable blindly.

## 10. Before / after measurements

**Cursor function, micro-benchmark:**

| | before | after |
|---|---|---|
| `overMap()` per pointer sample | 12 µs | 0.07 µs |
| | | **180× faster** |

**Correctness:** 8 of 8 behaviour tests pass, including modal suppression.

**Frame timing, steady state:**

| | before | after |
|---|---|---|
| p95 (two runs) | 28.6 / 27.9 ms | 27.8 / 28.0 ms |

**Unchanged — within noise.** The fix removes a `document.querySelector` from a
pointer handler and makes the function 180× cheaper, but **it produced no
measurable improvement in frames per second**, because at 12 µs the function
was never the bottleneck. The 42.5 ms `pathGen` is.

I am reporting it this way deliberately. The brief says *"Do not claim that
something has been fixed unless it has been tested."* It was tested, and the
honest result is: real defect, real micro-benchmark win, no FPS win.

**Card layout regression guard** (the earlier typography work): `text-fit.mjs`
at 1440×900, 14 views — **0 defect instances, 0 distinct.**

## 11. Remaining problems

**Confirmed:**

1. **`pathGen` 42.5 ms per country commit.** The real ceiling. Four levers
   tested and rejected; `map2/` is the measured answer, behind `?map2=1`, not
   enabled.
2. **XProtect bursts to 87–123% CPU.** macOS's own scanner. Explains
   intermittent browser sluggishness. Not actionable from this project.
3. **:3010 duplicate server.** Redundant, harmless, still running.
4. **Nothing is committed.** Three sessions of work sits in the working tree.

**Possible, unverified:**

5. **Safari/WebKit untested.** No local WebKit and no iOS simulator on this
   Mac. Everything above is Chrome on an M1 Max.
6. **Mobile frame timing** was measured under CPU throttling in the harness,
   not on a real phone.

**Ruled out, with evidence:** Python scripts, cron, scheduled tasks, Claude
hooks, launchd, file watchers, hot reload, listener leaks, animation leaks,
DOM leaks, WebGL context leaks, unwanted reloads, console errors, the
Downloads copy, and all four node processes.
