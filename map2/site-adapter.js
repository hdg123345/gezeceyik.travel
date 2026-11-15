// Phase 10, the reversible half: mount map engine v2 inside the REAL Gezeceyik
// page, behind ?map2=1. Nothing here runs without that flag.
//
// It touches no existing code path. The old engine is left exactly as it is --
// still constructed, still holding its own state, simply made invisible -- so
// dropping the flag restores the site with no cleanup. Everything else on the
// page (header, destination panel, cards, planner, inquiry, typography,
// responsive rules) is untouched and keeps working.
//
// Known cost of that choice: with the flag on, BOTH engines exist, and the old
// one still pays its compositor bill. This is a preview switch, not the final
// hand-over; phase 11 removes the old engine outright.
import { createMapEngine } from "./engine.js";
import { COUNTRIES } from "./countries.js";

const VF = ".vf-crt,.vf-grade,.vf-tone,.vf-haze,.vf-halo,.vf-lens,.vf-leak,.vf-scan," +
           ".vf-phos,.vf-roll,.vf-noise,.vf-frame,.vf-dust,.film-grain,.crt-frame," +
           "#page-noise-layer";

// The old engine's annotation does NOT live inside #world-map-bg -- these are
// siblings of it on <body>, so hiding the map alone left every city name,
// landmark and route drawn twice, once by each engine. Found by looking: the
// Thailand view showed CHIANG MAI, HUA HIN, KOH SAMUI and HAT YAI doubled.
const OLD_OVERLAYS = "#world-map-labels, #flight-path-svg, #thailand-route-svg, svg.gfx-landmarks";

const style = document.createElement("style");
style.textContent = `
  /* The film and annotation layers are pure decoration and nothing measures
     them, so they are removed outright rather than made transparent.
     #world-map-bg is the exception and stays at opacity 0 on purpose: the old
     engine projects by measuring its box, and display:none zeroes that box,
     which breaks the very enterCountry() this adapter depends on to keep the
     site's own view state honest. It is hidden, not disabled -- phase 11 is
     what removes it. */
  ${VF}, ${OLD_OVERLAYS} { display: none !important; }
  #world-map-bg { opacity: 0 !important; pointer-events: none !important; }
  #map2-stage { position: fixed; inset: 0; z-index: -1; }
  #map2-flag { position: fixed; right: 12px; bottom: 12px; z-index: 11020;
    font: 500 10px/1 ui-monospace, Menlo, monospace; letter-spacing: .12em;
    text-transform: uppercase; color: #f1e8d6; background: rgba(12,10,7,.8);
    border: 1px solid rgba(241,232,214,.3); padding: 6px 9px; pointer-events: none; }
`;
document.head.appendChild(style);

const stage = document.createElement("div");
stage.id = "map2-stage";
document.body.appendChild(stage);

const map = await createMapEngine(stage, { lang: document.documentElement.lang === "en" ? "en" : "tr" });
window.__map2 = map;

const flag = document.createElement("div");
flag.id = "map2-flag";
flag.textContent = "map engine v2";
document.body.appendChild(flag);

// --- the site's own controls drive it; none of them are modified ------------
// `.dest-item` specifically, NOT [data-country]: that attribute is also on
// <body> and on all 241 SVG country paths, so a bare attribute selector flew
// to Thailand on every click anywhere on the page.
const DEST = ".dest-item[data-country]";

document.addEventListener("click", e => {
  const dest = e.target.closest(DEST);
  if (dest) {
    const key = (dest.getAttribute("data-country") || "").toLowerCase();
    if (COUNTRIES[key]) map.enter(key);
    return;
  }
  if (e.target.closest(".site-top__brand")) map.home();
}, true);          // capture: observe the click, never swallow it

document.addEventListener("pointerover", e => {
  const dest = e.target.closest(DEST);
  if (!dest) return;
  const key = (dest.getAttribute("data-country") || "").toLowerCase();
  if (COUNTRIES[key]) map.prefetch(key);        // upload before it is asked for
}, { passive: true, capture: true });

for (const b of document.querySelectorAll("[data-lang]"))
  b.addEventListener("click", () => map.setLang(b.getAttribute("data-lang") === "en" ? "en" : "tr"));

// --- scroll ----------------------------------------------------------------
// The camera leans in a little as the page is scrolled, and leans back out on
// the way up. Deliberately a small, reversible nudge rather than a reach into
// the site's own scroll camera: that timeline (camP, countryEntered, the
// contact-leg budget) belongs to the old engine, and reproducing it is the part
// of phase 10 that still has to be designed rather than guessed at.
let base = null, pending = 0;
map.on(e => { if (e.type === "arrived") base = map.camera; });
addEventListener("scroll", () => {
  if (!base || pending) return;
  pending = requestAnimationFrame(() => {
    pending = 0;
    const span = Math.max(1, document.body.scrollHeight - innerHeight);
    const p = Math.min(1, Math.max(0, scrollY / span));
    map.setCamera({ zoom: base.zoom * (1 + 0.28 * p) });
  });
}, { passive: true });

console.info("[map2] engine v2 mounted — the old map is hidden, not removed. Drop ?map2=1 to go back.");
