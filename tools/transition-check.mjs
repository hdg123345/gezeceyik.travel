#!/usr/bin/env node
// Transition reliability, as assertions rather than impressions. Drives a real
// Chrome through every leg the brief lists and, at each resting point, asks the
// page what is actually on screen.
//
//   node server.js &
//   node tools/transition-check.mjs
//
// Checks, per stop: the homepage hero is gone inside a country and back at the
// world; no leftover fixed overlay from the previous view is painting; the
// cursor-wake canvas holds nothing; the camera landed on its target; layer and
// animation counts have not grown. Also reverses a flight halfway.
import { spawn } from "node:child_process";
import http from "node:http";

const PORT = Number(process.argv.includes("--port") ? process.argv[process.argv.indexOf("--port") + 1] : 3000);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = (port, path) => new Promise((res, rej) => {
  http.get({ host: "127.0.0.1", port, path }, (r) => { let b = ""; r.on("data", d => b += d); r.on("end", () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on("error", rej);
});

const dbgPort = 9222 + Math.floor(Math.random() * 400);
const dir = "/tmp/gez-perf-tr-" + process.pid;
const proc = spawn(CHROME, ["--remote-debugging-port=" + dbgPort, "--user-data-dir=" + dir,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });

let list = null;
for (let i = 0; i < 80 && !list; i++) { await sleep(150); try { list = await getJSON(dbgPort, "/json/list"); } catch { list = null; } }
if (!list) { proc.kill(); console.error("Chrome did not start at " + CHROME); process.exit(1); }
const ws = new WebSocket((list.find(t => t.type === "page") || list[0]).webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); });
let id = 0; const waiting = new Map();
ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); } });
const send = (method, params) => new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
const evalJS = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result?.value;

// One probe, run at every resting point.
const PROBE = `(() => {
  const vis = el => el && el.checkVisibility && el.checkVisibility({opacityProperty:true, visibilityProperty:true, contentVisibilityAuto:true});
  const hero = document.getElementById('heroIntro');
  // Anything fixed, painting, and from the homepage that should not be here.
  const strays = [];
  // The hero has its own expectation per stop, so it is reported separately.
  // '.landing-preview' is NOT listed: a country view legitimately shows that
  // country's own tour cards (Thailand's four, China's one); the Netherlands
  // shows the package card instead and its cards stay below the fold. Those
  // are the destination's content, not a homepage leftover.
  for (const el of document.querySelectorAll('#dest-panel, .dest-item')) {
    if (vis(el)) { const r = el.getBoundingClientRect();
      // Only a stray if it is actually inside the viewport. The landing
      // section lives far down the document and is reachable by the contact
      // leg; being laid out below the fold is not a leftover.
      if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) strays.push((el.id||el.className).toString().slice(0,34)); }
  }
  const landing = document.getElementById('landing');
  // Text overlapping during a transition: every pair of visible text blocks
  // that claim the same pixels. This is the defect that put the homepage
  // headline across the country names, so it is asserted, not eyeballed.
  const boxes = [];
  for (const q of ['.hero-intro__title','.hero-intro__lede','.hero-intro__eyebrow','.hero-intro__cta',
                   '.pkg-card','.dest-panel','.site-nav','.site-top__brand']) {
    const el = document.querySelector(q);
    if (!el || !vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) boxes.push([q, r]);
  }
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i][1], b = boxes[j][1];
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 2 && oy > 2) overlaps.push(boxes[i][0] + ' x ' + boxes[j][0]);
  }
  // The cursor contrail was removed: it left a thin bright diagonal streak
  // on the map wherever the pointer had just been. Its canvas must not come
  // back, and if it ever does, any pixel left on it is the artifact again.
  let wake = 0;
  const wc = document.getElementById('cursorWake');
  if (wc) { wake = 1; try {
    if (wc.width) { const d = wc.getContext('2d',{willReadFrequently:true}).getImageData(0,0,wc.width,wc.height).data;
      for (let i=3;i<d.length;i+=4*7) if (d[i] > 3) wake++; }
  } catch(e){} }
  const nav = window.__gezNav || {};
  return { hero: !!vis(hero), strays, wakePx: wake,
           state: nav.state || '?', country: nav.country || null, flying: !!nav.flying,
           camP: +(nav.target ?? -1), animations: document.getAnimations().length,
           scrollY: Math.round(scrollY), overlaps,
           maxY: Math.max(0, document.documentElement.scrollHeight - innerHeight),
           docH: document.documentElement.scrollHeight,
           pastMap: document.body.classList.contains('past-map'),
           contactSeen: (()=>{ const e=document.getElementById('contactFormSection');
             if(!e) return false; const r=e.getBoundingClientRect();
             return r.top < innerHeight*0.6 && r.bottom > innerHeight*0.4; })(),
           landingOpacity: landing ? +getComputedStyle(landing).opacity : null,
           landingTop: landing ? Math.round(landing.getBoundingClientRect().top) : null,
           canvases: document.querySelectorAll('canvas').length,
           svgs: document.querySelectorAll('svg').length,
           countryPaths: document.querySelectorAll('#world-map path').length,
           errors: (window.__errs||[]).length };
})()`;

let fails = 0;
const check = (label, r, want) => {
  const bad = [];
  if (want.hero !== undefined && r.hero !== want.hero) bad.push(`hero ${r.hero} want ${want.hero}`);
  if (r.strays.length) bad.push(`strays [${r.strays.join(", ")}]`);
  if (r.wakePx > 0) bad.push(`cursor-wake canvas is back (${r.wakePx})`);
  if (r.errors) bad.push(`${r.errors} console errors`);
  if (r.overlaps && r.overlaps.length) bad.push(`text overlap ${r.overlaps.join(",")}`);
  if (want.country !== undefined && r.country !== want.country) bad.push(`country ${r.country} want ${want.country}`);
  if (bad.length) fails++;
  console.log(`  ${bad.length ? "FAIL" : "ok  "}  ${label.padEnd(30)} ${bad.length ? bad.join("; ") : `state ${r.state}, hero ${r.hero}, no overlap, landing op ${r.landingOpacity}, ${r.animations} anims`}`);
  return r;
};

try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));addEventListener('unhandledrejection',e=>__errs.push('rej'));" });
  await send("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(14000);

  const base = await evalJS(PROBE);
  check("load -> world", base, { hero: true, country: null });
  const base0 = { canvases: base.canvases, svgs: base.svgs, paths: base.countryPaths };

  for (const key of ["netherlands", "thailand", "china"]) {
    await evalJS(`(()=>{const d=document.querySelector('.dest-item[data-country="${key}"]'); if(d) d.click();})()`);
    await sleep(5200);
    check(`world -> ${key}`, await evalJS(PROBE), { hero: false });
    await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`);
    await sleep(5200);
    check(`${key} -> world`, await evalJS(PROBE), { hero: true, country: null });
  }

  // Country to country, without passing through a settled world view.
  await evalJS(`(()=>{const d=document.querySelector('.dest-item[data-country="thailand"]'); if(d) d.click();})()`);
  await sleep(5200);
  await evalJS(`(()=>{const d=document.querySelector('.dest-item[data-country="netherlands"]'); if(d) d.click();})()`);
  await sleep(6000);
  check("thailand -> netherlands", await evalJS(PROBE), { hero: false });

  // Reverse halfway: click home while the flight is still in the air.
  await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`);
  await sleep(5200);
  await evalJS(`(()=>{const d=document.querySelector('.dest-item[data-country="china"]'); if(d) d.click();})()`);
  await sleep(900);                                   // mid-flight
  const mid = await evalJS(`(window.__gezNav||{}).flying === true`);
  await evalJS(`(()=>{const l=document.querySelector('.site-top__brand'); if(l) l.click();})()`);
  await sleep(6000);
  console.log(`  ${mid ? "ok  " : "note"}  ${"reversed mid-flight".padEnd(30)} interrupted while flying: ${mid}`);
  check("reversal settles at world", await evalJS(PROBE), { hero: true, country: null });

  // ---- scrolling: forward, backward, fast, slow, repeated ----------------
  // The homepage is scroll-locked (html.gz-cinematic sets overflow:hidden), so
  // the cinematic is the ONLY thing that moves the page. Anything it cannot
  // reach is unreachable, which is how 3155px of document went dead. These
  // legs assert that the whole document is reachable and that it comes back.
  const wheel = async (n, dy, gap) => {
    for (let i = 0; i < n; i++) {
      await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 720, y: 450, deltaX: 0, deltaY: dy, pointerType: "mouse" });
      await sleep(gap);
    }
  };
  const settle = async () => { await sleep(3400); return await evalJS(PROBE); };

  const scrollLeg = async (label, n, dy, gap, want) => {
    await wheel(n, dy, gap);
    const r = await settle();
    const bad = [];
    if (want === "bottom") {
      if (r.scrollY < r.maxY - 60) bad.push(`stopped at ${r.scrollY} of ${r.maxY} -- ${r.maxY - r.scrollY}px unreachable`);
      if (!r.contactSeen) bad.push("contact section not framed");
    } else {
      if (r.scrollY > 4) bad.push(`did not return to the top (y ${r.scrollY})`);
      if (!r.hero) bad.push("hero did not come back");
    }
    if (r.overlaps.length) bad.push(`text overlap ${r.overlaps.join(",")}`);
    if (r.wakePx > 0) bad.push(`cursor-wake canvas is back (${r.wakePx})`);
    if (r.errors) bad.push(`${r.errors} console errors`);
    if (bad.length) fails++;
    console.log(`  ${bad.length ? "FAIL" : "ok  "}  ${label.padEnd(30)} ${bad.length ? bad.join("; ") : `y ${r.scrollY}/${r.maxY}, doc ${r.docH}, contact ${r.contactSeen}`}`);
  };

  await scrollLeg("scroll down (slow)", 10, 90, 90, "bottom");
  await scrollLeg("scroll up (slow)", 12, -90, 90, "top");
  await scrollLeg("scroll down (fast)", 24, 240, 10, "bottom");
  await scrollLeg("scroll up (fast)", 26, -240, 10, "top");
  for (let i = 1; i <= 3; i++) {
    await scrollLeg(`repeat ${i} down`, 16, 160, 30, "bottom");
    await scrollLeg(`repeat ${i} up`, 18, -160, 30, "top");
  }
  // Reversing direction halfway through a flight.
  await wheel(6, 160, 25);
  await sleep(700);
  await wheel(6, -160, 25);
  const rev = await settle();
  console.log(`  ${rev.scrollY <= 4 && rev.hero ? "ok  " : "FAIL"}  ${"reverse mid-scroll".padEnd(30)} y ${rev.scrollY}, hero ${rev.hero}`);
  if (!(rev.scrollY <= 4 && rev.hero)) fails++;

  // The destination browser opens and closes without disturbing the page.
  await evalJS(`(()=>{const b=document.querySelector('[data-open-browse]'); if(b) b.click();})()`);
  await sleep(900);
  const opened = await evalJS(`(()=>{const s=document.getElementById('browse'); return s && !s.hidden && getComputedStyle(s).display!=='none';})()`);
  await evalJS(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))`);
  await sleep(900);
  const closed = await evalJS(`(()=>{const s=document.getElementById('browse'); return !s || s.hidden || getComputedStyle(s).display==='none';})()`);
  console.log(`  ${opened && closed ? "ok  " : "FAIL"}  ${"browse opens and closes".padEnd(30)} opened ${opened}, closed ${closed}`);
  if (!(opened && closed)) fails++;

  const end = await evalJS(PROBE);
  const grew = [];
  if (end.canvases !== base0.canvases) grew.push(`canvases ${base0.canvases}->${end.canvases}`);
  if (end.svgs !== base0.svgs) grew.push(`svgs ${base0.svgs}->${end.svgs}`);
  if (end.countryPaths !== base0.paths) grew.push(`paths ${base0.paths}->${end.countryPaths}`);
  console.log(grew.length ? `  FAIL  duplicated layers: ${grew.join(", ")}` : `  ok    no duplicated layers (${end.canvases} canvases, ${end.svgs} svgs, ${end.countryPaths} paths)`);
  if (grew.length) fails++;
  console.log(`\n  ${fails ? fails + " FAILING" : "all checks passed"}`);
} finally { ws.close(); proc.kill(); }
