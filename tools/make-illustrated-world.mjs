// Bakes the Gezeceyik illustrated world into ONE equirectangular texture.
//
// The old engine drew this every camera commit: topojson -> d3-geo -> ~180 SVG
// <path> country fills, regenerated as path strings on each move. That is the
// 13% of CPU and the 235-617 ms long tasks the profile found. The picture never
// changes, so it has no business being computed at runtime at all -- it is an
// illustration, and an illustration is a texture.
//
// Tints and adjacency colouring are the site's own (index.html, data-tint 0-11).
// No new dependency: topojson is decoded here in ~30 lines and the polygons are
// scanline-filled directly, because equirectangular is a linear map.
import fs from "node:fs";
import sharp from "sharp";

const SS = 2;                              // supersample, then box-down
const W = 4096, H = 2048;
const TINTS = ["#a3ba8b","#cbc089","#8fae87","#d9bd92","#7f9e84","#c9a887",
               "#b4c193","#c08f72","#94a87f","#ddcea8","#c4a46b","#bd9f79"];
const rgb = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];

const topo = JSON.parse(fs.readFileSync(".ne-cache/countries-50m.json","utf8"));
const obj = topo.objects.countries;
const { scale:[sx,sy], translate:[tx,ty] } = topo.transform;

// --- topojson arcs -> absolute lon/lat
const arcs = topo.arcs.map(arc => {
  let x = 0, y = 0;
  return arc.map(([dx,dy]) => { x += dx; y += dy; return [x*sx+tx, y*sy+ty]; });
});
const ring = idxs => {
  const pts = [];
  for (const i of idxs) {
    const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
    for (let k = pts.length ? 1 : 0; k < a.length; k++) pts.push(a[k]);
  }
  return pts;
};
const polysOf = g =>
  g.type === "Polygon" ? [g.arcs] : g.type === "MultiPolygon" ? g.arcs : [];

// Unwrap a ring's longitudes into one continuous run. Without this, a ring that
// steps from +179 to -179 (Russia, Fiji, Antarctica) gets a 358-degree-long
// horizontal edge, and the scanline fill paints a band across the whole map --
// which is exactly the stripe the first bake produced.
function unwrap(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    let lon = pts[i][0];
    const prev = out[i-1][0];
    while (lon - prev > 180) lon -= 360;
    while (lon - prev < -180) lon += 360;
    out.push([lon, pts[i][1]]);
  }
  return out;
}

// --- adjacency straight off the topology: two countries sharing an arc touch
const key = i => (i < 0 ? ~i : i);
const owners = new Map();
obj.geometries.forEach((g, gi) => {
  for (const poly of polysOf(g)) for (const r of poly) for (const i of r) {
    const k = key(i); if (!owners.has(k)) owners.set(k, new Set()); owners.get(k).add(gi);
  }
});
const adj = obj.geometries.map(() => new Set());
for (const set of owners.values()) {
  const a = [...set];
  for (let i=0;i<a.length;i++) for (let j=i+1;j<a.length;j++) { adj[a[i]].add(a[j]); adj[a[j]].add(a[i]); }
}
// Greedy colouring, largest-degree first so big neighbours are decided early.
// Among the tints a country MAY take, pick deterministically-pseudo-randomly
// rather than the lowest index: picking the lowest is correct but uses only 5
// of the 12 tints, and the palette's variety is the point of the illustration.
const order = obj.geometries.map((_,i)=>i).sort((a,b)=>adj[b].size-adj[a].size);
const colour = new Array(obj.geometries.length).fill(-1);
let rnd = 20251110;                                  // fixed seed = reproducible build
const next = () => (rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const i of order) {
  const taken = new Set([...adj[i]].map(n => colour[n]).filter(c => c >= 0));
  const free = TINTS.map((_, c) => c).filter(c => !taken.has(c));
  colour[i] = free.length ? free[Math.floor(next() * free.length)] : 0;
}

// --- rasterise
const bw = W*SS, bh = H*SS;
// Transparent ocean, but with the sea's own colour already in the RGB. Mipmaps
// blend RGB across the alpha edge, so leaving it black would ring every
// coastline with a dark fringe the moment the map is viewed zoomed out.
const buf = Buffer.alloc(bw*bh*4, 0);
for (let i = 0; i < buf.length; i += 4) { buf[i] = 0x5f; buf[i+1] = 0x87; buf[i+2] = 0x94; }
const toPx = ([lon,lat]) => [ (lon+180)/360*bw, (90-lat)/180*bh ];

function fillRings(rings, [r,g,b]) {
  // Draw at -360 / 0 / +360 so antimeridian countries wrap instead of smearing.
  for (const shift of [-bw * 2, -bw, 0, bw, bw * 2]) {
    const polys = rings.map(rr => rr.map(p => { const q = toPx(p); return [q[0]+shift, q[1]]; }));
    let minY=Infinity, maxY=-Infinity, minX=Infinity, maxX=-Infinity;
    for (const p of polys) for (const [x,y] of p) {
      if (y<minY)minY=y; if (y>maxY)maxY=y; if (x<minX)minX=x; if (x>maxX)maxX=x;
    }
    if (maxX < 0 || minX > bw) continue;
    const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(bh-1, Math.ceil(maxY));
    const xs = [];
    for (let y = y0; y <= y1; y++) {
      const cy = y + 0.5; xs.length = 0;
      for (const p of polys) for (let i=0, n=p.length; i<n; i++) {
        const [ax,ay] = p[i], [bx,by] = p[(i+1)%n];
        if ((ay > cy) === (by > cy)) continue;
        xs.push(ax + (cy-ay)/(by-ay)*(bx-ax));
      }
      if (xs.length < 2) continue;
      xs.sort((a,b)=>a-b);
      for (let i=0;i+1<xs.length;i+=2) {                    // even-odd: holes work
        const sxp = Math.max(0, Math.ceil(xs[i]-0.5)), exp = Math.min(bw-1, Math.floor(xs[i+1]-0.5));
        for (let x = sxp; x <= exp; x++) {
          const o = (y*bw+x)*4;
          buf[o]=r; buf[o+1]=g; buf[o+2]=b; buf[o+3]=255;
        }
      }
    }
  }
}

let painted = 0;
obj.geometries.forEach((g, gi) => {
  const col = rgb(TINTS[colour[gi]]);
  for (const poly of polysOf(g)) { fillRings(poly.map(r => unwrap(ring(r))), col); painted++; }
});

const out = "illustrated-world.png";
await sharp(buf, { raw: { width: bw, height: bh, channels: 4 } })
  .resize(W, H, { kernel: "lanczos3" })
  .png({ compressionLevel: 9, palette: true, colours: 128 })
  .toFile(out);

const bad = colour.map((c,i)=>[...adj[i]].some(n=>colour[n]===c)).filter(Boolean).length;
console.log("countries:", obj.geometries.length, " polygons painted:", painted);
console.log("tints used:", new Set(colour).size, "/", TINTS.length,
            " neighbours sharing a tint:", bad, bad===0 ? "(none - clean adjacency colouring)" : "");
console.log("wrote", out, (fs.statSync(out).size/1048576).toFixed(2), "MB at", W+"x"+H);
