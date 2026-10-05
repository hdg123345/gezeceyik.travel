#!/usr/bin/env node
// The world's inland water, at the two tiers the map draws the world at.
//
// The map draws country polygons, and until this existed "water" was simply
// wherever no country was drawn -- so every lake on earth was land, and the
// one place inland water appeared at all was inside a destination country's
// own detail file. The same square kilometre was therefore land at the world
// view and water at the close-up, which is a classification changing with
// zoom rather than a level of detail.
//
//   node tools/make-water.mjs
//
// Writes maps/water-110m.json (the world view) and maps/water-50m.json (the
// regional tier), mirroring the country tiers exactly. A destination's own
// 1:10m lakes come from its detail file and replace these inside its window.
// `kind` is Natural Earth's own featureclass, so what counts as a lake, a
// reservoir or an alkaline lake is the dataset's judgement, not a guess from
// shape or colour.
import { readFile, writeFile, access, mkdir } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CACHE = path.join(ROOT, ".ne-cache");
const NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
const TOL = { "110m": 0.02, "50m": 0.004 };     // ~2 km and ~400 m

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

// Quantise and drop points that add nothing at that precision. A pure
// function of the coordinate, so a lake that shares its shore with a
// coastline keeps sharing it.
function thin(c, t) {
  const q = (v) => +(Math.round(v / t) * t).toFixed(Math.max(2, Math.ceil(-Math.log10(t)) + 1));
  const walk = (x) => {
    if (typeof x[0] === "number") return [q(x[0]), q(x[1])];
    const out = [];
    for (const y of x) {
      const p = walk(y);
      if (typeof p[0] === "number" && out.length) {
        const prev = out[out.length - 1];
        if (prev[0] === p[0] && prev[1] === p[1]) continue;
      }
      out.push(p);
    }
    // a ring thinned below a triangle encloses nothing; drop it
    return typeof x[0][0] === "number" && out.length < 4 ? null : out;
  };
  return walk(c);
}
const drop = (a) => Array.isArray(a) ? a.map(drop).filter((x) => x !== null && (!Array.isArray(x) || x.length)) : a;

for (const tier of ["110m", "50m"]) {
  const src = await ne(`ne_${tier}_lakes.geojson`);
  const feats = [];
  for (const f of src.features) {
    if (!f.geometry) continue;
    const g = { type: f.geometry.type, coordinates: drop(thin(f.geometry.coordinates, TOL[tier])) };
    const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    if (!polys.length || !polys[0] || !polys[0].length) continue;
    feats.push({ type: "Feature",
      properties: { name: f.properties.name || "", kind: f.properties.featureclass || "Lake" },
      geometry: g });
  }
  let pts = 0;
  for (const f of feats) (function w(c) { typeof c[0] === "number" ? pts++ : c.forEach(w); })(f.geometry.coordinates);
  const out = { tier, source: "Natural Earth " + tier + " lakes (public domain)",
                water: { type: "FeatureCollection", features: feats } };
  const json = JSON.stringify(out);
  await mkdir(path.join(ROOT, "maps"), { recursive: true });
  await writeFile(path.join(ROOT, "maps", `water-${tier}.json`), json);
  console.log(`wrote maps/water-${tier}.json  ${(json.length / 1024).toFixed(0)} kB  ${feats.length} features, ${pts} points`);
  const kinds = {};
  feats.forEach((f) => { kinds[f.properties.kind] = (kinds[f.properties.kind] || 0) + 1; });
  console.log("   kinds:", Object.entries(kinds).map(([k, v]) => k + " " + v).join(", "));
}
