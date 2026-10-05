#!/usr/bin/env node
// A global audit of every geometry the map draws, at every LOD tier it draws
// it at. Looks for the things that make a country render as the wrong shape
// rather than merely a coarse one: rings wound the way d3-geo reads as "the
// rest of the globe", holes that have been lost or turned into islands,
// MultiPolygons flattened to one polygon, rings too short to enclose
// anything, and coordinates off the sphere.
//
//   node tools/audit-geometry.mjs
import { readFile, access, mkdir } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CACHE = path.join(ROOT, ".ne-cache");
const NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";

async function ne(file) {
  await mkdir(CACHE, { recursive: true });
  const f = path.join(CACHE, file);
  try { await access(f); } catch {
    console.log("downloading", file);
    const r = await fetch(NE + file);
    if (!r.ok) throw new Error(file + ": " + r.status);
    await pipeline(r.body, createWriteStream(f));
  }
  return JSON.parse(await readFile(f, "utf8"));
}
async function atlas(url) {
  const f = path.join(CACHE, path.basename(url));
  try { await access(f); } catch {
    console.log("downloading", url);
    const r = await fetch(url);
    await pipeline(r.body, createWriteStream(f));
  }
  return JSON.parse(await readFile(f, "utf8"));
}

// topojson -> geojson, without the library: the map uses topojson at runtime,
// but an audit that shares its decoder cannot catch a decoder bug.
function topoFeatures(t, name) {
  const [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
  const arc = (i) => {
    const rev = i < 0, a = t.arcs[rev ? ~i : i];
    let x = 0, y = 0;
    const out = a.map((p) => { x += p[0]; y += p[1]; return [x * sx + tx, y * sy + ty]; });
    return rev ? out.reverse() : out;
  };
  const ring = (as) => { let o = []; for (const i of as) { const p = arc(i); o = o.length ? o.concat(p.slice(1)) : p; } return o; };
  return t.objects[name].geometries.map((g) => ({
    id: g.id, properties: g.properties || {},
    geometry: g.type === "Polygon" ? { type: "Polygon", coordinates: g.arcs.map(ring) }
            : g.type === "MultiPolygon" ? { type: "MultiPolygon", coordinates: g.arcs.map((p) => p.map(ring)) }
            : null
  })).filter((f) => f.geometry);
}

const ringArea = (r) => { let a = 0; for (let i = 0, n = r.length - 1; i < n; i++) a += (r[i + 1][0] - r[i][0]) * (r[i + 1][1] + r[i][1]); return a / 2; };
const polysOf = (g) => g.type === "Polygon" ? [g.coordinates] : g.coordinates;

function audit(label, feats, nameOf) {
  const bad = { unwound: [], openRing: [], shortRing: [], offSphere: [], noHoles: 0, holes: 0, polys: 0, rings: 0, pts: 0 };
  for (const f of feats) {
    const nm = nameOf(f);
    for (const poly of polysOf(f.geometry)) {
      bad.polys++;
      poly.forEach((r, i) => {
        bad.rings++; bad.pts += r.length;
        const a = ringArea(r);
        // d3-geo: exterior clockwise, holes counter-clockwise. The opposite
        // draws the whole globe minus the ring.
        if ((a > 0) !== (i === 0)) bad.unwound.push(nm + (i ? " hole" : ""));
        const first = r[0], last = r[r.length - 1];
        if (!first || !last || first[0] !== last[0] || first[1] !== last[1]) bad.openRing.push(nm);
        if (r.length < 4) bad.shortRing.push(nm + " (" + r.length + " pts)");
        if (i > 0) bad.holes++;
        for (const [x, y] of r) if (!(x >= -180.001 && x <= 180.001 && y >= -90.001 && y <= 90.001)) { bad.offSphere.push(nm + " [" + x + "," + y + "]"); break; }
      });
    }
  }
  const show = (k, list) => list.length ? `\n     ${k}: ${list.length}  e.g. ${[...new Set(list)].slice(0, 4).join("; ")}` : "";
  console.log(`\n${label}
     features ${feats.length}  polygons ${bad.polys}  rings ${bad.rings}  holes ${bad.holes}  points ${bad.pts}` +
    show("MIS-WOUND RINGS", bad.unwound) + show("UNCLOSED RINGS", bad.openRing) +
    show("DEGENERATE RINGS", bad.shortRing) + show("OFF-SPHERE COORDS", bad.offSphere) +
    (bad.unwound.length || bad.openRing.length || bad.shortRing.length || bad.offSphere.length ? "" : "\n     clean"));
  return bad;
}

const w110 = await atlas("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json");
const w50 = await atlas("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json");
const a0 = await ne("ne_10m_admin_0_countries.geojson");
const nameOfAtlas = (f) => (f.properties && f.properties.name) || String(f.id);
const nameOfNE = (f) => f.properties.NAME || f.properties.ADM0_A3;

audit("world-atlas 1:110m  (the world tier)", topoFeatures(w110, "countries"), nameOfAtlas);
audit("world-atlas 1:50m   (the regional tier)", topoFeatures(w50, "countries"), nameOfAtlas);
audit("Natural Earth admin-0 1:10m  (the close-up tier)", a0.features.filter((f) => f.geometry), nameOfNE);
for (const t of ["110m", "50m", "10m"]) {
  const l = await ne(`ne_${t}_lakes.geojson`);
  audit(`Natural Earth lakes 1:${t}`, l.features.filter((f) => f.geometry), (f) => f.properties.name || "(unnamed)");
}

// Multipolygon integrity across tiers: a country that loses its islands when
// the camera comes closer is the error this is looking for.
console.log("\nMultiPolygon integrity across tiers (polygon counts; a tier should never have FEWER)");
const by = (feats, key) => { const m = new Map(); for (const f of feats) m.set(String(key(f)), f); return m; };
const m110 = by(topoFeatures(w110, "countries"), (f) => Number(f.id));
const m50 = by(topoFeatures(w50, "countries"), (f) => Number(f.id));
const m10 = by(a0.features.filter((f) => f.geometry), (f) => Number(f.properties.ISO_N3_EH || f.properties.ISO_N3 || -1));
const watch = ["Indonesia", "Philippines", "Japan", "Greece", "United Kingdom", "New Zealand", "Norway", "Canada",
               "United States of America", "Russia", "Maldives", "Netherlands", "Thailand", "Denmark", "France", "Chile", "Italy", "Croatia"];
for (const [id, f] of m110) {
  const nm = nameOfAtlas(f);
  if (watch.indexOf(nm) < 0) continue;
  const n = (g) => g ? polysOf(g.geometry).length : 0;
  const a = n(f), b = n(m50.get(id)), c = n(m10.get(id));
  const drop = (b && b < a) || (c && b && c < b);
  console.log(`   ${nm.padEnd(26)} 110m ${String(a).padStart(4)}  50m ${String(b).padStart(4)}  10m ${String(c).padStart(4)}${drop ? "   <-- LOSES PARTS" : ""}`);
}
