#!/usr/bin/env node
// Build a country's geographic detail file: its provinces from geoBoundaries
// (gbOpen, CC0/CC-BY — far more detailed than Natural Earth's finest tier:
// 135k vertices for the Netherlands against 2.3k), its rivers, lakes and
// cities from Natural Earth (public domain).
// its provinces, the major rivers and lakes across it, and its larger cities.
// Writes maps/<name>-detail.json, which the map loads when that country is
// prepared and reveals progressively as the camera closes in.
//
//   node tools/make-country-detail.mjs --name netherlands --iso NLD --bounds 1,11,48,56
//   node tools/make-country-detail.mjs --name thailand --iso THA --bounds 96,107,5,21 --cities 10
//
//   --name    country id; writes maps/<name>-detail.json
//   --iso     ISO 3166-1 alpha-3, used to pick provinces and cities
//   --bounds  lon0,lon1,lat0,lat1 to clip rivers and lakes to
//   --cities  how many cities to keep, largest first (default 8)
//   --pick    curated cities instead, "Name[:tier][:left][@lon,lat]" by ";" 
//   --tol     coordinate precision for rivers/lakes (default 0.0005, ~50m)
//   --budget  province vertices to keep after simplification (default 24000)
//   --provinces  "ne" to force Natural Earth (public domain) instead of
//             geoBoundaries -- some countries are published there under ODbL,
//             which is share-alike; the printed licence says which
//
// Sources cache in .ne-cache/ (git- and deploy-ignored).
import { mkdir, writeFile, readFile, access } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, "..");
const CACHE = path.join(ROOT, ".ne-cache");
const NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
const SETS = {
  countries: "ne_10m_admin_0_countries.geojson",
  provinces: "ne_10m_admin_1_states_provinces.geojson",
  rivers: "ne_10m_rivers_lake_centerlines.geojson",
  lakes: "ne_10m_lakes.geojson",
  cities: "ne_10m_populated_places_simple.geojson"
};

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const name = arg("name"), iso = (arg("iso") || "").toUpperCase();
const bounds = (arg("bounds") || "").split(",").map(Number);
const maxCities = Number(arg("cities", 8));
const tol = Number(arg("tol", 0.0005));
const budget = Number(arg("budget", 24000));   // province vertices to keep
const provSource = String(arg("provinces", "gb")).toLowerCase();
if (!name || !iso || bounds.length !== 4 || bounds.some(Number.isNaN)) {
  console.error("usage: --name <id> --iso <ISO3> --bounds lon0,lon1,lat0,lat1 [--cities 8] [--tol 0.002]");
  process.exit(1);
}
const [lon0, lon1, lat0, lat1] = bounds;

async function load(key) {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, SETS[key]);
  try { await access(file); } catch {
    console.log("downloading", SETS[key]);
    const res = await fetch(NE + SETS[key]);
    if (!res.ok) throw new Error(SETS[key] + ": " + res.status);
    await pipeline(res.body, createWriteStream(file));
  }
  return JSON.parse(await readFile(file, "utf8"));
}

// Round coordinates to a quantum and drop points that add nothing at it.
// Quantising is a pure function of the coordinate, so two countries that
// share a border -- which in Natural Earth means the same vertices -- still
// share it afterwards, and dropping consecutive duplicates is symmetric
// under reversal, so it holds even though neighbours traverse that border
// the other way round. (Douglas-Peucker is NOT: it would tear the border
// open. That is why this is the only thinning the regional tier gets.)
function thin(coords, t) {
  const q = (v) => Math.round(v / t) * t;
  const dp = Math.max(2, Math.ceil(-Math.log10(t)) + 1);
  const walk = (c) => {
    if (typeof c[0] === "number") return [+q(c[0]).toFixed(dp), +q(c[1]).toFixed(dp)];
    const out = [];
    for (const x of c) {
      const p = walk(x);
      if (typeof p[0] === "number" && out.length) {
        const prev = out[out.length - 1];
        if (prev[0] === p[0] && prev[1] === p[1]) continue;
      }
      out.push(p);
    }
    return out;
  };
  return walk(coords);
}
const thinGeom = (g, t) => g && { type: g.type, coordinates: thin(g.coordinates, t === undefined ? tol : t) };
const hits = (g) => {                       // does the geometry touch the window?
  let lo = Infinity, hi = -Infinity, la = Infinity, lb = -Infinity;
  (function walk(c) {
    if (typeof c[0] === "number") { lo = Math.min(lo, c[0]); hi = Math.max(hi, c[0]); la = Math.min(la, c[1]); lb = Math.max(lb, c[1]); return; }
    c.forEach(walk);
  })(g.coordinates);
  return hi >= lon0 && lo <= lon1 && lb >= lat0 && la <= lat1;
};

// --- provinces -------------------------------------------------------------
// geoBoundaries (gbOpen) first: far more detailed than Natural Earth's finest
// tier -- 135k vertices for the Netherlands against 2.3k -- then simplified
// with Douglas-Peucker to a vertex budget, so a country is as detailed as it
// needs to be and no heavier. Natural Earth is the fallback.
function dp(points, eps) {
  if (points.length < 3) return points;
  let max = 0, idx = 0;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i];
    const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [points[0], points[points.length - 1]];
  return dp(points.slice(0, idx + 1), eps).slice(0, -1).concat(dp(points.slice(idx), eps));
}
// A ring is closed (first point == last), so its two endpoints coincide and
// every perpendicular distance from that degenerate baseline is zero --
// Douglas-Peucker on it returns two points and the country collapses. Split
// the ring at the point farthest from the start, simplify both halves, close.
function simplifyRing(ring, eps) {
  if (ring.length < 5) return ring;
  const a = ring[0];
  let far = 1, fd = -1;
  for (let i = 1; i < ring.length - 1; i++) {
    const d = (ring[i][0] - a[0]) ** 2 + (ring[i][1] - a[1]) ** 2;
    if (d > fd) { fd = d; far = i; }
  }
  const first = dp(ring.slice(0, far + 1), eps);
  const second = dp(ring.slice(far), eps);
  const out = first.slice(0, -1).concat(second);
  if (out.length < 4) return ring.slice(0, 4).concat([ring[0]]);
  const last = out[out.length - 1];
  if (last[0] !== out[0][0] || last[1] !== out[0][1]) out.push(out[0]);
  return out;
}
const mapRings = (g, fn) => {
  const depth = g.type === "Polygon" ? 1 : 2;
  const walk = (c, d) => d === 0 ? fn(c) : c.map(x => walk(x, d - 1));
  return { type: g.type, coordinates: walk(g.coordinates, depth) };
};
const countPts = (g) => { let n = 0; (function w(c) { if (typeof c[0] === "number") n++; else c.forEach(w); })(g.coordinates); return n; };
const round5 = (g) => mapRings(g, r => r.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]));
// d3-geo reads a ring's winding as which side is inside: exteriors clockwise,
// holes counter-clockwise -- the opposite of RFC 7946, and what Natural Earth
// happens to ship. geoBoundaries comes out of shapefiles the other way round,
// so a province drawn as-is is the whole globe MINUS itself: the country
// turns inside out and floods the screen. Rewind by ring position; GeoJSON
// already fixes index 0 as the exterior and the rest as holes.
const ringArea = (r) => { let a = 0; for (let i = 0, n = r.length - 1; i < n; i++) a += (r[i + 1][0] - r[i][0]) * (r[i + 1][1] + r[i][1]); return a / 2; };
const rewind = (g) => {
  const fix = (rings) => rings.map((r, i) => (ringArea(r) > 0) === (i === 0) ? r : r.slice().reverse());
  return g.type === "Polygon" ? { type: g.type, coordinates: fix(g.coordinates) }
                              : { type: g.type, coordinates: g.coordinates.map(fix) };
};

async function geoBoundaryProvinces() {
  if (provSource === "ne") return null;
  try {
    const meta = await (await fetch(`https://www.geoboundaries.org/api/current/gbOpen/${iso}/ADM1/`)).json();
    const m = Array.isArray(meta) ? meta[0] : meta;
    if (!m || !m.gjDownloadURL) return null;
    await mkdir(CACHE, { recursive: true });
    const file = path.join(CACHE, `gb-${iso}-ADM1.geojson`);
    try { await access(file); } catch {
      console.log("downloading geoBoundaries", iso, "ADM1");
      const res = await fetch(m.gjDownloadURL);
      if (!res.ok) return null;
      await pipeline(res.body, createWriteStream(file));
    }
    const gj = JSON.parse(await readFile(file, "utf8"));
    const raw = gj.features.filter(f => f.geometry);
    const before = raw.reduce((n, f) => n + countPts(f.geometry), 0);
    let lo = 0.00002, hi = 0.05, best = null, bestN = 0;
    for (let i = 0; i < 20; i++) {
      const eps = (lo + hi) / 2;
      const out = raw.map(f => mapRings(f.geometry, r => simplifyRing(r, eps)));
      const n = out.reduce((a, g) => a + countPts(g), 0);
      if (process.env.DEBUG_DP) console.log("   eps", eps.toFixed(5), "->", n);
      if (n > budget) lo = eps; else { hi = eps; best = out; bestN = n; }
    }
    if (!best) return null;
    console.log(`provinces from geoBoundaries (${m.boundaryLicense || "open"}): ${before} -> ${bestN} vertices`);
    return raw.map((f, i) => ({ type: "Feature",
      properties: { name: f.properties.shapeName || f.properties.name || "" },
      geometry: rewind(round5(best[i])) }));
  } catch (e) { console.warn("geoBoundaries unavailable (" + e.message + "); using Natural Earth"); return null; }
}

const gbProv = await geoBoundaryProvinces();
const prov = await load("provinces");
// adm0_a3 carries the country; some entries use a suffixed code for a
// dependency (NL1 for the European Netherlands), so match on the prefix.
const neProvinces = prov.features
  .filter(f => String(f.properties.adm0_a3 || "").toUpperCase().startsWith(iso.slice(0, 2)) &&
               String(f.properties.admin || "").length > 0 &&
               (String(f.properties.adm0_a3).toUpperCase() === iso ||
                String(f.properties.iso_3166_2 || "").toUpperCase().startsWith(iso.slice(0, 2) + "-")))
  .filter(f => f.geometry && hits(f.geometry))      // inside the window only:
                                                    // overseas parts of the same
                                                    // country stay out of its view
  .map(f => ({ type: "Feature", properties: { name: f.properties.name || "" }, geometry: thinGeom(f.geometry) }));

// geoBoundaries publishes ADMINISTRATIVE boundaries, and those run out over
// water: the Wadden Sea belongs to Fryslan, the Oosterschelde to Zeeland. On
// their own they fill the estuaries in and swallow the islands -- the country
// stops being recognisable however many vertices it has. Natural Earth's are
// cut to the coastline but carry a tenth of the detail. So ship both: `land`
// is the real coastline, `provinces` the detailed seams, and the page fills
// the first and clips the second to it.
const provinces = gbProv || neProvinces;

// --- land ------------------------------------------------------------------
// ONE dissolved outline per country, from Natural Earth's admin-0 tier. This
// is the country's own geometry -- the page swaps it into the feature the
// world map already holds, so the path, the highlight, the wash's spotlight
// hole and the camera's framing all read one object and there is no second
// shape to keep in step. Not the admin-1 union: that is a dozen polygons
// whose shared edges would be stroked as if they were coast.
const a0 = await load("countries");
const isoOf = (f) => String(f.properties.ADM0_A3 || f.properties.adm0_a3 || f.properties.ISO_A3 || "").toUpperCase();
const inWindow = (ring, W) => {
  const [a0_, a1_, b0_, b1_] = W || [lon0, lon1, lat0, lat1];
  let lo = Infinity, hi = -Infinity, la = Infinity, lb = -Infinity;
  for (const [x, y] of ring) { if (x < lo) lo = x; if (x > hi) hi = x; if (y < la) la = y; if (y > lb) lb = y; }
  return hi >= a0_ && lo <= a1_ && lb >= b0_ && la <= b1_;
};
// Several Natural Earth admin-0 features can share a country's code -- France
// and Clipperton Island both carry 250 -- so the sovereign country wins over
// a dependency rather than whichever happens to come first.
const a0matches = a0.features.filter(f => isoOf(f) === iso);
const a0f = a0matches.find(f => String(f.properties.TYPE || "") === "Country") || a0matches[0];
let land = null;
if (a0f && a0f.geometry) {
  const g = a0f.geometry;
  // Overseas parts of the same country (the Dutch Caribbean sits 70 degrees
  // west of the Netherlands) are dropped by the same window the rest of the
  // file is clipped to, polygon by polygon.
  const polys = (g.type === "Polygon" ? [g.coordinates] : g.coordinates).filter(p => inWindow(p[0]));
  if (polys.length) {
    const geom = polys.length === 1 ? { type: "Polygon", coordinates: polys[0] }
                                    : { type: "MultiPolygon", coordinates: polys };
    land = [{ type: "Feature", properties: { name: a0f.properties.NAME || name }, geometry: rewind(thinGeom(geom)) }];
    console.log(`land from Natural Earth admin-0: ${countPts(land[0].geometry)} vertices, ${polys.length} polygons`);
  }
}
if (!land) console.warn("no admin-0 outline for " + iso + "; the page will keep the world topology's");

// --- neighbours ------------------------------------------------------------
// The land AROUND this country, from the SAME admin-0 tier it uses itself.
//
// The map's regional tier is 1:50m, which is right for a country framed at 8x
// -- measured at 30-35 vertices per 100px of drawn outline around Thailand.
// At 27x the same data is stretched over three times the screen and falls to
// 7-14 per 100px, which is the "Europe looks cruder than Asia" everyone sees.
// Same dataset, same projection, same code: just more magnification. So a
// country whose flight zoom is high enough carries its neighbours at 1:10m
// too, and the rule is the zoom, not the country.
//
//   --zoom <n>   this country's flight zoom (from __gezMap.quality()).
//                At or above --zoom-10m the neighbours are written.
const ZOOM = Number(arg("zoom", 0));
const ZOOM_10M = Number(arg("zoom-10m", 12));
let neighbours = null;
if (land && ZOOM >= ZOOM_10M) {
  // What the camera can see from this country's close-up, in Mercator units,
  // the same expansion the page uses -- measure() frames every country to the
  // same share of the viewport height.
  const myOf = (t) => Math.log(Math.tan(Math.PI / 4 + t * Math.PI / 360)) * 180 / Math.PI;
  const latOf = (u) => (Math.atan(Math.exp(u * Math.PI / 180)) - Math.PI / 4) * 360 / Math.PI;
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90;
  (function w(c) { if (typeof c[0] === "number") { if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; } else c.forEach(w); })(land[0].geometry.coordinates);
  const cx = (x0 + x1) / 2, cy = (myOf(y0) + myOf(y1)) / 2;
  const hy = Math.max((myOf(y1) - myOf(y0)) / 2, 0.05) * 2.5;
  const hx = hy * 2.0;
  const W = [cx - hx * 1.4, latOf(cy - hy), cx + hx * 0.75, latOf(cy + hy)];
  // Sutherland-Hodgman against that window. A rectangle is convex, so this is
  // exact -- and it is what stops a neighbour that merely touches the window
  // from bringing its whole coastline with it.
  const clipRing = (ring) => {
    const edges = [
      [p => p[0] >= W[0], (a, b) => [W[0], a[1] + (b[1] - a[1]) * (W[0] - a[0]) / (b[0] - a[0])]],
      [p => p[0] <= W[2], (a, b) => [W[2], a[1] + (b[1] - a[1]) * (W[2] - a[0]) / (b[0] - a[0])]],
      [p => p[1] >= W[1], (a, b) => [a[0] + (b[0] - a[0]) * (W[1] - a[1]) / (b[1] - a[1]), W[1]]],
      [p => p[1] <= W[3], (a, b) => [a[0] + (b[0] - a[0]) * (W[3] - a[1]) / (b[1] - a[1]), W[3]]]
    ];
    let out = ring.slice(0, -1);
    for (const [inside, cut] of edges) {
      const src = out; out = [];
      for (let i = 0; i < src.length; i++) {
        const a = src[i], b = src[(i + 1) % src.length];
        const ai = inside(a), bi = inside(b);
        if (ai) out.push(a);
        if (ai !== bi) out.push(cut(a, b));
      }
      if (out.length < 3) return null;
    }
    out.push(out[0]);
    return out.length >= 4 ? out : null;
  };
  const touches = (ring) => {
    let lo = Infinity, hi = -Infinity, la = Infinity, lb = -Infinity;
    for (const [x, y] of ring) { if (x < lo) lo = x; if (x > hi) hi = x; if (y < la) la = y; if (y > lb) lb = y; }
    return hi >= W[0] && lo <= W[2] && lb >= W[1] && la <= W[3];
  };
  // A ring needs four points to be a closed ring. Drop the ones thinning has
  // collapsed, and any polygon left with none.
  const pruneRings = (geom) => {
    if (!geom || !geom.coordinates) return null;
    const ok = (ring) => Array.isArray(ring) && ring.length >= 4;
    if (geom.type === "Polygon") {
      const rings = geom.coordinates.filter(ok);
      return rings.length ? { type: "Polygon", coordinates: rings } : null;
    }
    if (geom.type === "MultiPolygon") {
      const polys = geom.coordinates.map((poly) => poly.filter(ok)).filter((poly) => poly.length);
      return polys.length ? { type: "MultiPolygon", coordinates: polys } : null;
    }
    return geom;
  };
  // Precision to ship: a third of a pixel at this country's own close-up.
  // Precision to ship, and it has to MATCH the destination's own land: the
  // neighbours exist so a shared border is drawn from one dataset, and
  // thinning them further quantises that border away from it again. Tried at
  // 1/3000 (~1.7 device px) to claw back commit time: that is wider than the
  // 0.6-0.85px stroke, so it trades a seam for the saving. Left at 1/6000.
  const nTol = Math.max(0.0004, (W[2] - W[0]) / 6000);
  neighbours = [];
  for (const f of a0.features) {
    if (!f.geometry || isoOf(f) === iso) continue;
    const n3 = String(f.properties.ISO_N3_EH || f.properties.ISO_N3 || "");
    if (!n3 || n3 === "-99") continue;
    const polys = [];
    for (const poly of (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)) {
      if (!touches(poly[0])) continue;
      const rings = poly.map(clipRing).filter(Boolean);
      if (rings.length) polys.push(rings);
    }
    if (!polys.length) continue;
    const geom = polys.length === 1 ? { type: "Polygon", coordinates: polys[0] }
                                    : { type: "MultiPolygon", coordinates: polys };
    // clipRing guarantees >= 4 points, but thinGeom runs AFTER it: it quantises
    // to a grid, and a ring small enough collapses to one or two distinct points
    // on that grid. Thailand's window is wide enough to graze Indonesia, the
    // Philippines, Japan and the Seychelles, and left 144 rings under 4 points,
    // some of them a SINGLE point. d3-geo cannot close those -- its MultiPolygon
    // lineEnd walks off the end of the ring and throws, which took the whole
    // country view down with it (the camera never left the world map). The
    // Netherlands never hit it because its window clips almost nothing.
    const thinned = pruneRings(thinGeom(geom, nTol));
    if (!thinned) continue;
    neighbours.push({ type: "Feature", id: n3, properties: { name: f.properties.NAME || "" },
                      geometry: rewind(thinned) });
  }
  const nPts = neighbours.reduce((n, f) => n + countPts(f.geometry), 0);
  console.log(`neighbours at 1:10m (flight zoom ${ZOOM} >= ${ZOOM_10M}): ${neighbours.length} countries, ${nPts} vertices` +
              ` in ${W.map(v => v.toFixed(1)).join(",")}`);
} else if (land) {
  console.log(`neighbours: none written (flight zoom ${ZOOM || "unset"} < ${ZOOM_10M}; the 1:50m regional tier is enough)`);
}

const riv = await load("rivers");
const rivers = riv.features
  .filter(f => f.geometry && hits(f.geometry))
  .filter(f => (f.properties.scalerank == null || f.properties.scalerank <= 7))
  .map(f => ({ type: "Feature", properties: { name: f.properties.name || "" }, geometry: thinGeom(f.geometry) }));

const lak = await load("lakes");
const lakes = lak.features
  .filter(f => f.geometry && hits(f.geometry))
  // `kind` is Natural Earth's own featureclass, so what counts as a lake, a
  // reservoir or an alkaline lake is the dataset's call, not a guess.
  .map(f => ({ type: "Feature", properties: { name: f.properties.name || "", kind: f.properties.featureclass || "Lake" }, geometry: thinGeom(f.geometry) }));

// A travel map is not an administrative one. Ranked by population the ten
// biggest Thai places are provincial capitals -- Udon Thani, Khon Kaen,
// Nakhon Ratchasima -- while the names a reader actually recognises sit far
// down the list: Krabi is 31k, Hua Hin 50k. Population is the wrong signal
// and Natural Earth carries no other, so --pick takes an ordered, tiered
// list instead:
//
//   --pick "Bangkok:1;Chiang Mai:1;Krabi:2;Pattaya:2@100.8825,12.9276"
//
// The tier (1 strongest, 3 subtlest) travels with the city and drives the
// label's weight on the map; @lon,lat supplies a place the populated-places
// set does not carry at all -- Pattaya and Ko Samui are both absent from it,
// and naming their provinces instead (Chon Buri, Surat Thani) is the atlas
// answer, not the travel one. Without --pick the rule is unchanged: the
// largest N, untiered, which is what every other country still uses.
const pickArg = String(arg("pick", ""));
const cit = await load("cities");
const inCountry = cit.features
  .filter(f => String(f.properties.adm0_a3 || "").toUpperCase() === iso)
  .filter(f => { const [x, y] = f.geometry.coordinates; return x >= lon0 && x <= lon1 && y >= lat0 && y <= lat1; });
const asCity = (f, tier) => ({
  name: f.properties.name, pop: f.properties.pop_max || 0,
  lonlat: [ +f.geometry.coordinates[0].toFixed(4), +f.geometry.coordinates[1].toFixed(4) ],
  ...(tier ? { tier } : {})
});
const cities = pickArg
  ? pickArg.split(";").map(e => e.trim()).filter(Boolean).map(entry => {
      const [head, at] = entry.split("@");
      const [rawName, tierStr, sideStr] = head.split(":");
      const nm = rawName.trim(), tier = Number(tierStr || 2);
      // "left" hangs the name off the left of its dot instead of the right.
      // The coordinate is untouched -- this is which side the type sits on,
      // which is how an atlas separates two places too close to share a side.
      const side = (sideStr || "").trim().toLowerCase();
      if (side && side !== "left") throw new Error("--pick: side must be \"left\": " + entry);
      if (!(tier >= 1 && tier <= 3)) throw new Error("--pick: tier must be 1-3: " + entry);
      if (at) {
        const [x, y] = at.split(",").map(Number);
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("--pick: bad coordinates: " + entry);
        if (x < lon0 || x > lon1 || y < lat0 || y > lat1) throw new Error("--pick: " + nm + " is outside --bounds");
        return { name: nm, pop: 0, lonlat: [+x.toFixed(4), +y.toFixed(4)], tier, ...(side ? { side } : {}) };
      }
      const f = inCountry.find(g => String(g.properties.name || "").toLowerCase() === nm.toLowerCase());
      if (!f) throw new Error("--pick: " + nm + " is not in " + SETS.cities + " for " + iso + " -- give it as \"" + nm + "@lon,lat\"");
      return { ...asCity(f, tier), ...(side ? { side } : {}) };
    })
  : inCountry
      .sort((a, b) => (b.properties.pop_max || 0) - (a.properties.pop_max || 0))
      .slice(0, maxCities)
      .map(f => asCity(f));

const out = {
  iso, bounds,
  provinces: { type: "FeatureCollection", features: provinces },
  ...(land ? { land: { type: "FeatureCollection", features: land } } : {}),
  ...(neighbours && neighbours.length ? { neighbours: { type: "FeatureCollection", features: neighbours } } : {}),
  rivers: { type: "FeatureCollection", features: rivers },
  lakes: { type: "FeatureCollection", features: lakes },
  cities
};
await mkdir(path.join(ROOT, "maps"), { recursive: true });
const file = path.join(ROOT, "maps", `${name}-detail.json`);
const json = JSON.stringify(out);
await writeFile(file, json);
console.log(`\nwrote maps/${name}-detail.json  ${(json.length / 1024).toFixed(0)} kB`);
console.log(`  provinces ${provinces.length}  land ${land ? countPts(land[0].geometry) + " pts" : "none"}  rivers ${rivers.length}  lakes ${lakes.length}  cities ${cities.length}`);
console.log(`  cities: ${cities.map(c => c.name).join(", ")}`);
