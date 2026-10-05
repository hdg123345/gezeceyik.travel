#!/usr/bin/env node
// One pipeline for every linear geographic layer the map draws globally:
// first-order administrative boundaries, and rivers. Natural Earth publishes
// both as LINES, which is what this map wants -- the country fills are
// already drawn, so a province polygon would only repaint the same colour,
// and a line cannot run outside its country, cross a neighbour or change a
// shape. A shared boundary is one feature drawn once, so Douglas-Peucker on
// it moves both sides together and nothing comes apart.
//
//   node tools/make-lines.mjs --source admin1
//   node tools/make-lines.mjs --source rivers
//
//   --tol   Douglas-Peucker tolerance in degrees (default per source)
//   --min   drop fragments whose extent is under this, in degrees
//   --grid  bucket size in degrees for the map's culling (default 3)
//   --rank  keep features at or below this Natural Earth scalerank
//
// Each output is bucketed into a grid, one MultiLineString per bucket with
// its own box, so the same culling that skips off-screen countries skips
// these. Rivers carry Natural Earth's own scalerank per bucket, which is what
// the map gates them on: a rank is the dataset's judgement of how important a
// river is, not a guess from its length on screen.
import { readFile, writeFile, access, mkdir } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CACHE = path.join(ROOT, ".ne-cache");
const NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
const SOURCES = {
  admin1: { file: "ne_10m_admin_1_states_provinces_lines.geojson", out: "admin1-lines.json", tol: 0.025, min: 0.2, rank: null },
  rivers: { file: "ne_10m_rivers_lake_centerlines.geojson", out: "rivers-lines.json", tol: 0.02, min: 0.15, rank: 7 }
};
const argS = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const argN = (k, d) => { const v = argS(k, null); return v === null ? d : Number(v); };
const name = argS("source", "admin1");
const S = SOURCES[name];
if (!S) { console.error("usage: --source " + Object.keys(SOURCES).join("|")); process.exit(1); }
const TOL = argN("tol", S.tol), MIN = argN("min", S.min), GRID = argN("grid", 3), RANK = argN("rank", S.rank);

await mkdir(CACHE, { recursive: true });
const cached = path.join(CACHE, S.file);
try { await access(cached); } catch {
  console.log("downloading", S.file);
  const r = await fetch(NE + S.file);
  if (!r.ok) throw new Error(S.file + ": " + r.status);
  await pipeline(r.body, createWriteStream(cached));
}
const src = JSON.parse(await readFile(cached, "utf8"));

// Iterative Douglas-Peucker: the recursive form blows the stack on Natural
// Earth's longest rivers (the Nile arrives as one 9 000-point line).
function dp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [lo, hi] = stack.pop();
    if (hi - lo < 2) continue;
    const [ax, ay] = pts[lo], [bx, by] = pts[hi];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let max = -1, idx = -1;
    for (let i = lo + 1; i < hi; i++) {
      const [px, py] = pts[i];
      const d = len < 1e-12 ? Math.hypot(px - ax, py - ay)
                            : Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > eps) { keep[idx] = 1; stack.push([lo, idx], [idx, hi]); }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}
const extent = (l) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of l) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return Math.max(x1 - x0, y1 - y0);
};
const round = (l) => l.map((p) => [+p[0].toFixed(4), +p[1].toFixed(4)]);

const lines = [];
let before = 0, dropped = 0, skipped = 0;
for (const f of src.features) {
  if (!f.geometry) continue;
  const rank = f.properties.scalerank == null ? 0 : f.properties.scalerank;
  if (RANK != null && rank > RANK) { skipped++; continue; }
  const parts = f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const part of parts) {
    before += part.length;
    if (part.length < 2) continue;
    if (extent(part) < MIN) { dropped++; continue; }
    const s = dp(part, TOL);
    if (s.length >= 2) lines.push({ pts: round(s), rank });
  }
}

const buckets = new Map();
for (const l of lines) {
  const key = Math.floor(l.pts[0][0] / GRID) + "," + Math.floor(l.pts[0][1] / GRID) + "," + l.rank;
  if (!buckets.has(key)) buckets.set(key, { rank: l.rank, ls: [] });
  buckets.get(key).ls.push(l.pts);
}
const features = [];
let after = 0;
for (const [, b] of buckets) {
  for (const l of b.ls) after += l.length;
  features.push({ type: "Feature", properties: { rank: b.rank },
                  geometry: { type: "MultiLineString", coordinates: b.ls } });
}
const out = { source: "Natural Earth 10m " + name + " (public domain)", tol: TOL, min: MIN, grid: GRID, rank: RANK,
              lines: { type: "FeatureCollection", features } };
const json = JSON.stringify(out);
await mkdir(path.join(ROOT, "maps"), { recursive: true });
await writeFile(path.join(ROOT, "maps", S.out), json);
console.log(`wrote maps/${S.out}  ${(json.length / 1024).toFixed(0)} kB`);
console.log(`  ${features.length} buckets, ${lines.length} lines, ${before} -> ${after} points (${(100 * after / before).toFixed(1)}%)` +
  `, ${dropped} fragments under ${MIN} deg dropped` + (RANK != null ? `, ${skipped} features above scalerank ${RANK} skipped` : ""));
