#!/usr/bin/env node
// Frame times and per-commit cost through the country transitions, so a
// regression is a number rather than a feeling. Development only -- it drives
// a headless Chrome against the dev server and prints a table.
//
//   node server.js &
//   node tools/perf-check.mjs                 # the standard run
//   node tools/perf-check.mjs --cycles 20     # repeat the transitions
//   node tools/perf-check.mjs --dpr 2         # retina pixel counts
//
// What to watch, with the numbers measured on 14 Oct 2026 (M-series, dpr 2):
//   p50 frame            16.7ms      a steady 60fps; anything above is real
//   frames > 33ms        ~10 per leg concentrated in the commits
//   commit `countries`   ~52ms median, of which ~90% is `pathGen`
//   resource counts      FLAT across cycles -- growth is a leak
//
// `countries`/`pathGen` is d3 turning geometry into path strings for every
// drawn country, once per commit. It is the whole cost of a transition and the
// only thing worth optimising until it is not.
import { spawn } from "node:child_process";
import http from "node:http";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const CYCLES = Number(arg("cycles", 6));
const DPR = Number(arg("dpr", 2));
const PORT = Number(arg("port", 3000));
const REDRAW = arg("redraw", "");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = (port, path) => new Promise((res, rej) => {
  http.get({ host: "127.0.0.1", port, path }, (r) => { let b = ""; r.on("data", (d) => (b += d)); r.on("end", () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on("error", rej);
});

const dbgPort = 9222 + Math.floor(Math.random() * 400);
const dir = "/tmp/gez-perf-" + process.pid;
const proc = spawn(CHROME, ["--remote-debugging-port=" + dbgPort, "--user-data-dir=" + dir,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });

let list = null;
for (let i = 0; i < 80 && !list; i++) { await sleep(150); try { list = await getJSON(dbgPort, "/json/list"); } catch (e) { list = null; } }
if (!list) { proc.kill(); console.error("Chrome did not start. Is it installed at " + CHROME + "?"); process.exit(1); }
const ws = new WebSocket((list.find((t) => t.type === "page") || list[0]).webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); });
let id = 0; const waiting = new Map();
ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); } });
const send = (method, params) => new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
const evalJS = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;

const SAMPLER = `(() => { window.__f=[]; let last=performance.now();
  const RA=window.requestAnimationFrame.bind(window);
  (function loop(){ RA(function(){ const n=performance.now(); window.__f.push(n-last); last=n; loop(); }); })(); })()`;
const STATS = `(() => { const f=window.__f.slice().sort((a,b)=>a-b); window.__f=[];
  if(!f.length) return null; const q=p=>+f[Math.floor(f.length*p)].toFixed(1);
  return { n:f.length, p50:q(.5), p95:q(.95), max:+f[f.length-1].toFixed(1),
    long:f.filter(x=>x>33).length, lost:Math.round(f.filter(x=>x>16.7).reduce((a,b)=>a+(b-16.7),0)) }; })()`;
const RES = `(() => ({ dom:document.getElementsByTagName('*').length,
  paths:document.querySelectorAll('#world-map path').length,
  labels:document.querySelectorAll('#world-map-labels text').length,
  cards:document.querySelectorAll('#th-dest-layer .tz-card').length,
  canvases:document.querySelectorAll('canvas').length, svgs:document.querySelectorAll('svg').length,
  animations:document.getAnimations().length }))()`;

try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: DPR, mobile: false });
  await send("Page.navigate", { url: `http://localhost:${PORT}/?view=map&debug=perf` + (REDRAW ? "&redraw=" + REDRAW : "") });
  await sleep(15000);
  await evalJS(SAMPLER);
  const base = await evalJS(RES);
  console.log(`dpr ${DPR}, ${CYCLES} cycles, redraw ${REDRAW || 200}ms, budget 16.7ms\n`);
  console.log("  baseline resources " + JSON.stringify(base));

  const fmt = (s) => s ? `p50 ${String(s.p50).padStart(5)}  p95 ${String(s.p95).padStart(6)}  max ${String(s.max).padStart(6)}  >33ms ${String(s.long).padStart(3)}  lost ${String(s.lost).padStart(5)}ms` : "n/a";
  for (const key of ["thailand", "netherlands"]) {
    await evalJS(`window.__gezPerf && (window.__gezPerf.length = 0)`);
    await evalJS(`window.__f=[]`);
    await evalJS(`document.querySelector('.dest-item[data-country="${key}"]').click()`);
    await sleep(6500);
    console.log(`  enter ${key.padEnd(12)} ${fmt(await evalJS(STATS))}`);
    const commits = JSON.parse((await evalJS(`JSON.stringify(window.__gezPerf||[])`)) || "[]");
    if (commits.length) {
      const med = (k) => { const v = commits.map((r) => r[k] || 0).sort((a, b) => a - b); return +v[v.length >> 1].toFixed(1); };
      console.log(`     ${commits.length} commits -- countries ${med("countries")}ms median (pathGen ${med("pathGen")}ms), detail ${med("detail")}ms, terrain ${med("terrain")}ms, water ${med("water")}ms, lines ${med("lines")}ms`);
      console.log(`     paths drawn ${med("drawn")} median / culled ${med("culled")} median; worst commit ${Math.max(...commits.map(r=>r.countries||0)).toFixed(1)}ms at drawn ${commits.reduce((a,r)=>(r.countries||0)>(a.countries||0)?r:a).drawn}`);
    }
    await evalJS(`window.__f=[]`);
    await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`);
    await sleep(6000);
    console.log(`  exit  ${key.padEnd(12)} ${fmt(await evalJS(STATS))}`);
  }

  // Scrolling, which is what the cinematic camera is actually driven by and
  // the thing users report as sluggish. Real wheel events, not scrollTo: the
  // page takes `wheel` non-passively and runs the camera off it.
  const wheel = async (n, dy) => {
    for (let i = 0; i < n; i++) {
      await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 720, y: 450, deltaX: 0, deltaY: dy, pointerType: "mouse" });
      await sleep(16);
    }
  };
  await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`);
  await sleep(2500);
  for (const [label, n, dy] of [["scroll down", 90, 120], ["scroll up", 90, -120]]) {
    await evalJS(`window.__f=[]`);
    await wheel(n, dy);
    await sleep(900);
    console.log(`  ${label.padEnd(18)} ${fmt(await evalJS(STATS))}`);
  }
  await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`);
  await sleep(2500);

  const dests = ["thailand", "india", "netherlands"];
  for (let i = 1; i <= CYCLES; i++) {
    await evalJS(`document.querySelector('.dest-item[data-country="${dests[i % 3]}"]').click()`); await sleep(2600);
    await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`); await sleep(2200);
  }
  // Let the page go quiet first. The destinations list runs a short entry
  // animation per row when the world view comes back, so sampling straight
  // after a cycle counted 3 live `dest-in` animations and called it a leak.
  // They clear on their own -- verified across 8 cycles, always exactly 3 while
  // running and 0 once settled.
  await sleep(4500);
  const end = await evalJS(RES);
  const grew = Object.keys(base).filter((k) => end[k] !== base[k] && Math.abs(end[k] - base[k]) > 2);
  console.log("\n  after " + CYCLES + " cycles      " + JSON.stringify(end));
  console.log(grew.length ? "  LEAK? these grew: " + grew.map((k) => `${k} ${base[k]}->${end[k]}`).join(", ")
                          : "  resources flat -- no accumulation");
} finally { ws.close(); proc.kill(); }
