#!/usr/bin/env node
// Cut a country's close-up terrain tile, at the resolution its flight zoom
// needs, from NASA's Blue Marble Next Generation imagery (public domain), fit
// it to the world texture's grade, and print the COUNTRIES entry to paste.
//
//   node tools/make-country-tile.mjs --name japan --bounds 128,148,30,46 --zoom 12
//   node tools/make-country-tile.mjs --name italy --bounds 6,19,36,48 --zoom 18 --quality 82
//
//   --name     country id; writes maps/<name>.jpg
//   --bounds   lon0,lon1,lat0,lat1 of the crop, a little wider than the country
//   --zoom     the zoom the camera flies to (the site's quality report prints
//              it per country; leave it out and the tile is cut at 240 px/deg)
//   --width    viewport width to size for (default 1920, the widest common)
//   --dpr      device pixel ratio to size for (default 2)
//   --quality  JPEG quality (default 92)
//   --px       cut at exactly this many px/degree, overriding --zoom. Use it to
//              re-cut an existing tile at its shipped resolution (so only the
//              encoding changes) rather than at whatever the camera now wants.
//
// This WRITES maps/<name>.jpg every run -- there is no dry-run. Running it
// to read one of its warnings replaces the asset as a side effect, and the
// tone it prints has to be pasted into COUNTRIES or the tile renders with a
// fit made for a different crop. Check `git status maps/` afterwards.
//
// Needs `sharp`: npm i --no-save sharp
//
// The BMNG mosaic is eight 21600x21600 tiles, 240 px/degree:
//   A1 180W-90W  B1 90W-0  C1 0-90E  D1 90E-180E   (0-90N)
//   A2 ...       B2 ...    C2 ...    D2 ...        (90S-0)
// A crop may span two tiles; this script fetches and joins what it needs.
import { mkdir, writeFile, access } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import sharp from "sharp";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, "..");
const CACHE = path.join(ROOT, ".bmng-cache");
const BMNG = "https://eoimages.gsfc.nasa.gov/images/imagerecords/73000/73751/world.topo.bathy.200407.3x21600x21600.";
const PPD = 240;                       // BMNG tile resolution, px per degree
const WORLD = path.join(ROOT, "world-terrain-map.jpg");

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const name = arg("name");
const bounds = (arg("bounds") || "").split(",").map(Number);
const zoom = Number(arg("zoom", 0));
const vw = Number(arg("width", 1920));
const dpr = Number(arg("dpr", 2));
const quality = Number(arg("quality", 92));
if (!name || bounds.length !== 4 || bounds.some(Number.isNaN)) {
  console.error("usage: --name <stem> --bounds lon0,lon1,lat0,lat1 [--zoom z] [--width 1920] [--dpr 2] [--quality 82]");
  process.exit(1);
}
const [lon0, lon1, lat0, lat1] = bounds;

// What the camera magnifies to at that zoom, in source px per degree.
const required = zoom ? zoom * (vw / 6.5) * Math.PI / 180 * dpr : PPD;
const pxArg = Number(arg("px", 0));
const target = pxArg ? Math.min(PPD, pxArg)
                     : Math.min(PPD, Math.ceil(required * 1.05));   // 5% headroom, capped by the source
console.log(`camera needs ${required.toFixed(0)} px/deg at zoom ${zoom || "?"} (${vw}px wide, dpr ${dpr})`);
console.log(`cutting at ${target} px/deg (source is ${PPD})`);
// Does this window actually cover what the camera SEES at that zoom?
// The projection is d3.geoMercator with scale = zoom * (viewportWidth / 6.5),
// so a viewport of any width spans 6.5 / zoom radians -- the visible longitude
// span depends ONLY on the zoom, never on the window size:
//
//     degrees across the frame = 6.5 * 180 / (zoom * PI) = 372.4 / zoom
//
// Bounds drawn around the COUNTRY rather than around the FRAME leave the rest
// of the picture to fall back on the world texture at 11.4 px/deg, which at a
// country zoom is magnified about eighteen times. That is not subtle: measured
// inside the Netherlands view, land under the tile reads 6.5-10.8 of edge
// energy and London, five degrees outside it, reads 0.34.
// The camera is not centred on the country either -- the destination panel
// pushes the map left -- so the frame reaches further west than a symmetric
// window around the country suggests. Hence the margin below.
if (zoom) {
  const frameDeg = 6.5 * 180 / (zoom * Math.PI);
  const haveDeg = lon1 - lon0;
  if (haveDeg < frameDeg) {
    console.warn(`! these bounds span ${haveDeg.toFixed(1)} deg of longitude but zoom ${zoom} frames ${frameDeg.toFixed(1)} deg. ` +
      `${(100 * (1 - haveDeg / frameDeg)).toFixed(0)}% of the picture will fall back to the world texture (11.4 px/deg). ` +
      `Widen --bounds to at least ${frameDeg.toFixed(1)} deg, with margin on the side the panel pushes the map toward.`);
  } else {
    console.log(`coverage: ${haveDeg.toFixed(1)} deg of longitude against a ${frameDeg.toFixed(1)} deg frame at zoom ${zoom} -- covered`);
  }
}
if (required > PPD) console.warn(`! the source cannot supply ${required.toFixed(0)} px/deg; the crop will be ${(PPD / required).toFixed(2)}x short. Fly this country to a lower zoom, or find a higher-resolution source for it.`);

const quadrant = (lon, lat) => (lat >= 0 ? "1" : "2") &&
  ["A", "B", "C", "D"][Math.min(3, Math.max(0, Math.floor((lon + 180) / 90)))] + (lat >= 0 ? "1" : "2");
const tileOrigin = (q) => ({ lon: ["A", "B", "C", "D"].indexOf(q[0]) * 90 - 180, lat: q[1] === "1" ? 90 : 0 });

async function fetchTile(q) {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, q + ".jpg");
  try { await access(file); return file; } catch {}
  const url = BMNG + q + ".jpg";
  console.log("downloading", url, "(~50-120 MB, cached in .bmng-cache)");
  const res = await fetch(url);
  if (!res.ok) throw new Error("download failed: " + res.status);
  await pipeline(res.body, createWriteStream(file));
  return file;
}

// Pull the window out of whichever quadrant tiles it spans.
async function cut() {
  const w = Math.round((lon1 - lon0) * PPD), h = Math.round((lat1 - lat0) * PPD);
  const qs = new Set([quadrant(lon0 + 0.001, lat0 + 0.001), quadrant(lon1 - 0.001, lat0 + 0.001),
                      quadrant(lon0 + 0.001, lat1 - 0.001), quadrant(lon1 - 0.001, lat1 - 0.001)]);
  const parts = [];
  for (const q of qs) {
    const file = await fetchTile(q);
    const o = tileOrigin(q);
    const l = Math.max(lon0, o.lon), r = Math.min(lon1, o.lon + 90);
    const t = Math.min(lat1, o.lat), b = Math.max(lat0, o.lat - 90);
    if (!(r > l && t > b)) continue;
    const buf = await sharp(file, { limitInputPixels: false })
      .extract({ left: Math.round((l - o.lon) * PPD), top: Math.round((o.lat - t) * PPD),
                 width: Math.round((r - l) * PPD), height: Math.round((t - b) * PPD) })
      .png().toBuffer();
    parts.push({ input: buf, left: Math.round((l - lon0) * PPD), top: Math.round((lat1 - t) * PPD) });
  }
  // limitInputPixels: a crop spanning two BMNG quadrants builds a canvas
  // bigger than sharp's 268 MP default -- China at 94x60 deg and 240 px/deg
  // is 325 MP -- and it refused the composite. The quadrant reads above
  // already opt out; this is the same opt-out for the canvas they land on.
  return sharp({ create: { width: w, height: h, channels: 3, background: "#000" }, limitInputPixels: false })
    .composite(parts).png().toBuffer();
}

// The world texture is a brighter, bluer grade than raw NASA. Match the crop's
// mean land colour to the world texture's over the same window, per channel.
async function fitTone(cropBuf) {
  const m = await sharp(WORLD).metadata();
  const px = m.width / 360, py = m.height / 180;
  const w = Math.max(8, Math.round((lon1 - lon0) * px)), h = Math.max(8, Math.round((lat1 - lat0) * py));
  const world = await sharp(WORLD).extract({ left: Math.round((lon0 + 180) * px), top: Math.round((90 - lat1) * py), width: w, height: h }).removeAlpha().raw().toBuffer();
  const tile = await sharp(cropBuf, { limitInputPixels: false }).resize(w, h, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const lum = (b, i) => (0.299 * b[i * 3] + 0.587 * b[i * 3 + 1] + 0.114 * b[i * 3 + 2]) / 255;
  const st = [0, 0, 0], sw = [0, 0, 0]; let n = 0;
  for (let i = 0; i < w * h; i++) {
    if (lum(tile, i) < 0.14 || lum(world, i) < 0.14) continue;      // land in both
    for (let ch = 0; ch < 3; ch++) { st[ch] += tile[i * 3 + ch]; sw[ch] += world[i * 3 + ch]; }
    n++;
  }
  if (!n) { console.warn("! no shared land in this window; tone left at 1.0"); return [1, 1, 1].map(() => ({ slope: 1, intercept: 0 })); }
  return [0, 1, 2].map(ch => ({ slope: +((sw[ch] / n) / (st[ch] / n)).toFixed(4), intercept: 0 }));
}

const crop = await cut();
const scaled = target < PPD
  ? await sharp(crop, { limitInputPixels: false }).resize(Math.round((lon1 - lon0) * target), Math.round((lat1 - lat0) * target)).png().toBuffer()
  : crop;
const tone = await fitTone(scaled);
await mkdir(path.join(ROOT, "maps"), { recursive: true });
const out = path.join(ROOT, "maps", `${name}.jpg`);
// 92, not 82. BMNG is the ceiling for these tiles -- 240 px/deg, about 500m
// per pixel -- so every pixel the encoder throws away is detail that cannot
// come back from anywhere. Measured on the Netherlands crop against the
// uncompressed master: q82 kept 5.57 of 7.17 luminance edge energy, q92
// keeps 7.04, for 0.68MB -> 1.05MB. 4:4:4 matters as much as the quality
// number: at 4:2:0 the same crop kept only 1.94 of 4.29 CHROMA edge energy,
// and on satellite terrain the colour variation IS the land's character.
const info = await sharp(scaled, { limitInputPixels: false }).jpeg({ quality, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(out);
console.log(`\nwrote maps/${path.basename(out)}  ${info.width}x${info.height}  ${(info.size / 1048576).toFixed(2)} MB  ${(info.width / (lon1 - lon0)).toFixed(0)} px/deg\n`);
console.log(`closeup: { closeupImage: "maps/${name}.jpg", bounds: [${lon0}, ${lon1}, ${lat0}, ${lat1}], px: ${Math.round(info.width / (lon1 - lon0))},
           tone: [{ slope: ${tone[0].slope}, intercept: 0 },
                  { slope: ${tone[1].slope}, intercept: 0 },
                  { slope: ${tone[2].slope}, intercept: 0 }] }`);
