#!/usr/bin/env node
// Text fitting, as assertions rather than impressions. Drives a real Chrome
// through every surface that has cards and asks each text element whether it
// actually fits the box it is in.
//
//   node server.js &
//   node tools/text-fit.mjs [--port 3000] [--only home,browse] [--vp 1440x900]
//
// Six defects, all measured from layout rather than eyeballed:
//   clip     scrollWidth/Height exceeds the client box and overflow hides it
//   escape   the text's own rect leaves its card's padding box
//   ellipsis a truncating rule is actually truncating (not just declared)
//   overlap  two text blocks in one card claim the same pixels
//   low      the gap above the text block is far larger than the gap below it
//   uneven   sibling cards of one class put their title at different heights
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";

const arg = (f, d) => process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : d;
const PORT = Number(arg("--port", 3000));
const ONLY = arg("--only", "").split(",").filter(Boolean);
const SHOTS = arg("--shots", "");
const EVAL = arg("--eval", "");
const STRESS = process.argv.includes("--stress");
const VPS = arg("--vp", "1920x1080,1440x900,1024x768,390x844").split(",").map(s => {
  const [w, h] = s.split("x").map(Number); return { w, h, label: s };
});
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = (port, path) => new Promise((res, rej) => {
  http.get({ host: "127.0.0.1", port, path }, (r) => { let b = ""; r.on("data", d => b += d); r.on("end", () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on("error", rej);
});

const dbgPort = 9222 + Math.floor(Math.random() * 400);
const dir = "/tmp/gez-textfit-" + process.pid;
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

// Screenshots: the whole viewport, plus one tight clip per card group so the
// type is big enough in the image to judge by eye.
const CLIPS = ".bcard, .landing-preview, .pkg-card, .tz-card, .timeline__card, .howto-steps, .dest-panel, .hero-intro, .day-modal__body, .nat-info, .price-card";
async function shoot(dir, tag) {
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const png = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(`${dir}/${tag}.png`, Buffer.from(png.data, "base64"));
  const boxes = await evalJS(`(() => {
    const seen = new Set(), out = [];
    for (const el of document.querySelectorAll(${JSON.stringify(CLIPS)})) {
      try { if (!el.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue; } catch(e){}
      const r = el.getBoundingClientRect();
      if (r.width < 60 || r.height < 40) continue;
      if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const k = (el.className||'').toString().split(/\\s+/).filter(c=>/bcard|preview|pkg-card|tz-card|timeline__card|howto|dest-panel|hero-intro|day-modal|nat-info|price-card/.test(c))[0] || 'card';
      if (seen.has(k)) continue; seen.add(k);
      out.push({ k, x: Math.max(0, r.left - 6), y: Math.max(0, r.top - 6),
                 w: Math.min(innerWidth, r.width + 12), h: Math.min(innerHeight, r.height + 12) });
    }
    return out;
  })()`) || [];
  for (const b of boxes) {
    try {
      const c = await send("Page.captureScreenshot", { format: "png",
        clip: { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.w), height: Math.round(b.h), scale: 2 } });
      fs.writeFileSync(`${dir}/${tag}--${b.k}.png`, Buffer.from(c.data, "base64"));
    } catch (e) {}
  }
}

// ---------------------------------------------------------------------------
// The probe. Runs in the page, returns one row per defect.
// ---------------------------------------------------------------------------
const PROBE = `(() => {
  const CARDS = '.bcard,.tour-card,.landing-preview,.pkg-card,.tz-card,.timeline__card,' +
    '.howto-step,.dest-item,.price-card,.nat-info,.day-modal__card,.incl-card,.hero-intro,' +
    '.browse__sheet,.day-modal,.modal,.planner__sheet,.tab-panel,.pkg-tier,.faq-item,.trip-card';
  const vis = el => { try { return el.checkVisibility({opacityProperty:true, visibilityProperty:true, contentVisibilityAuto:true}); } catch(e) { return !!el.getClientRects().length; } };
  const name = el => {
    if (!el) return '(none)';
    let c = (el.className && el.className.toString ? el.className.toString() : '').trim().split(/\\s+/).filter(x=>x && !/^(is-|i18n$)/.test(x)).slice(0,2).join('.');
    return el.tagName.toLowerCase() + (c ? '.' + c : (el.id ? '#' + el.id : ''));
  };
  const txt = el => { let s=''; for (const n of el.childNodes) if (n.nodeType===3) s += n.nodeValue; return s.trim(); };
  const out = [];
  const push = (kind, el, card, detail, text) => out.push({
    kind, el: name(el), card: name(card),
    detail, text: (text || txt(el) || el.textContent || '').trim().replace(/\\s+/g,' ').slice(0,46)
  });

  // ---- per-element fitting --------------------------------------------
  const all = [...document.querySelectorAll('*')];
  const leaves = [];
  for (const el of all) {
    const t = txt(el);
    if (!t) continue;
    if (el.closest('svg, script, style, .visually-hidden, #map-labels, .vf-frame')) continue;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    const card = el.closest(CARDS);
    leaves.push({ el, r, cs, card, t });

    // clip: content wider/taller than the box, and the box hides it
    const ox = el.scrollWidth - el.clientWidth, oy = el.scrollHeight - el.clientHeight;
    const hidX = /hidden|clip/.test(cs.overflowX), hidY = /hidden|clip/.test(cs.overflowY);
    const clamp = +(cs.webkitLineClamp || 0) || /ellipsis/.test(cs.textOverflow);
    if (ox > 1 && hidX && !clamp) push('clip', el, card, 'scrollW ' + el.scrollWidth + ' > clientW ' + el.clientWidth);
    if (oy > 1 && hidY) push('clip', el, card, 'scrollH ' + el.scrollHeight + ' > clientH ' + el.clientHeight);
    if (ox > 1 && !hidX && card) {
      const cr = card.getBoundingClientRect();
      if (r.right > cr.right + 1 || r.left < cr.left - 1) push('escape', el, card, 'overflows card by ' + Math.round(Math.max(r.right-cr.right, cr.left-r.left)) + 'px');
    }
    // ellipsis actually truncating a name
    if (clamp && (ox > 1 || oy > 1)) push('ellipsis', el, card, (cs.webkitLineClamp ? 'line-clamp ' + cs.webkitLineClamp : 'text-overflow:ellipsis') + ' is cutting text');
  }

  // ---- text leaving, or being cut by, its card -------------------------
  // The card's own overflow is what matters, not the text element's: a title
  // that wraps to a second line fits ITSELF perfectly while being sliced off
  // by the card it sits in. The first version of this probe only asked the
  // text element and so reported a visibly clipped card as clean.
  for (const L of leaves) {
    if (!L.card || L.card === L.el) continue;
    const cs = getComputedStyle(L.card);
    // A SCROLL CONTAINER IS NOT A CLIPPED ONE.
    // .browse__sheet is max-height + overflow:auto, so everything below its
    // fold sits "past the padding box" by design and the reader scrolls to
    // it. Reporting that as text escaping its card produced 12 findings on a
    // panel that is working exactly as built. Only an axis the card actually
    // hides is a defect.
    const scrollsY = /auto|scroll/.test(cs.overflowY) || /auto|scroll/.test(cs.overflow);
    const hidden = /hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY) && !scrollsY;
    if (scrollsY) continue;
    const cr = L.card.getBoundingClientRect();
    const padB = cr.bottom - parseFloat(cs.paddingBottom || 0) - parseFloat(cs.borderBottomWidth || 0);
    const padT = cr.top + parseFloat(cs.paddingTop || 0) + parseFloat(cs.borderTopWidth || 0);
    // Against the border box when the card clips (that is where the knife
    // falls), against the padding box when it does not.
    const cutB = hidden ? cr.bottom : padB, cutT = hidden ? cr.top : padT;
    const kind = hidden ? 'clip' : 'escape';
    const how = hidden ? 'px of text cut off by the card' : 'px past the card padding box';
    if (L.r.bottom > cutB + 1.5) push(kind, L.el, L.card, Math.round(L.r.bottom - cutB) + how + ' (bottom)');
    else if (L.r.top < cutT - 1.5) push(kind, L.el, L.card, Math.round(cutT - L.r.top) + how + ' (top)');
  }

  // ---- pinned text that is off the bottom of the window ----------------
  // Content below the fold is normal; content below the fold inside a
  // position:fixed panel is unreachable, because nothing scrolls it into
  // view. The pinned tour panel is exactly that, so a card pushed past the
  // window edge there is lost, not merely further down.
  for (const L of leaves) {
    let fixed = null, reachable = false;
    for (let e = L.el; e && e !== document.body; e = e.parentElement) {
      const es = getComputedStyle(e);
      // Something between the text and the pinned ancestor scrolls, so the
      // reader can bring it into view. A fixed overlay whose inner sheet is
      // max-height + overflow:auto is the normal pattern here -- the howto
      // sheet and the day modal are both built that way -- and calling their
      // lower half unreachable was the same mistake as calling it escaped.
      if (/auto|scroll/.test(es.overflowY) && e.scrollHeight > e.clientHeight + 1) { reachable = true; break; }
      if (es.position === 'fixed') { fixed = e; break; }
    }
    if (!fixed || reachable) continue;
    const below = L.r.bottom - innerHeight, above = -L.r.top;
    if (below > 1) push('offscreen', L.el, L.card, Math.round(below) + 'px below the window, inside a pinned panel that cannot scroll');
    else if (above > 1) push('offscreen', L.el, L.card, Math.round(above) + 'px above the window, inside a pinned panel that cannot scroll');
  }

  // ---- a UA default margin left standing inside a designed card --------
  // <p> and the headings arrive with margin: 1em 0 from the browser. A card
  // that sets only margin-bottom keeps the other side, and in a flex column
  // margins do not collapse -- so the gap above that line is the designer's
  // value PLUS a whole em nobody asked for. That is what "inconsistent
  // spacing" looks like from the outside.
  for (const L of leaves) {
    if (!L.card || !L.el.matches('p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,figure,dl')) continue;
    const fs = parseFloat(L.cs.fontSize);
    for (const side of ['Top', 'Bottom']) {
      const m = parseFloat(L.cs['margin' + side]);
      if (Math.abs(m - fs) < 0.15 && m > 2) {
        push('ua-margin', L.el, L.card, 'margin-' + side.toLowerCase() + ' is the browser default 1em (' + m.toFixed(1) + 'px), never reset');
      }
    }
  }

  // ---- overlap between text blocks inside one card ---------------------
  const byCard = new Map();
  for (const L of leaves) if (L.card) { if (!byCard.has(L.card)) byCard.set(L.card, []); byCard.get(L.card).push(L); }
  for (const [card, items] of byCard) {
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (getComputedStyle(a.el).position === 'absolute' && getComputedStyle(b.el).position === 'absolute') { /* still checked */ }
      const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ox > 2 && oy > 2) push('overlap', a.el, card, name(a.el) + ' x ' + name(b.el) + ' share ' + Math.round(ox) + 'x' + Math.round(oy) + 'px', a.t);
    }
  }

  // ---- text sitting low in its card -----------------------------------
  for (const [card, items] of byCard) {
    const cs = getComputedStyle(card);
    if (cs.position === 'static' && !card.matches('.bcard,.tour-card,.landing-preview,.pkg-card,.howto-step,.timeline__card,.dest-item,.price-card')) continue;
    const cr = card.getBoundingClientRect();
    if (cr.height < 48) continue;
    // Only count text that is in normal flow: an absolutely placed caption
    // over an image is a different design, not a fitting bug.
    const flow = items.filter(L => getComputedStyle(L.el).position !== 'absolute' && getComputedStyle(L.el).position !== 'fixed');
    if (!flow.length) continue;
    const top = Math.min(...flow.map(L => L.r.top)), bot = Math.max(...flow.map(L => L.r.bottom));
    // The media block, where there is one, legitimately owns the top.
    const media = card.querySelector('.bcard__media,.landing-preview__media,img,picture,canvas');
    const mediaB = media && vis(media) ? media.getBoundingClientRect().bottom : null;
    const contentT = (mediaB !== null && mediaB > cr.top ? mediaB : cr.top + parseFloat(cs.paddingTop || 0) + parseFloat(cs.borderTopWidth || 0));
    const contentB = cr.bottom - parseFloat(cs.paddingBottom || 0) - parseFloat(cs.borderBottomWidth || 0);
    const gapT = top - contentT, gapB = contentB - bot;
    if (gapT > 26 && gapT > gapB * 2.4) push('low', flow[0].el, card, 'gap above ' + Math.round(gapT) + 'px vs below ' + Math.round(gapB) + 'px', flow[0].t);
  }

  // ---- sibling cards disagreeing on where the title goes ---------------
  const groups = new Map();
  for (const card of document.querySelectorAll(CARDS)) {
    if (!vis(card)) continue;
    const key = (card.parentElement ? name(card.parentElement) : '?') + ' > ' + (card.className||'').toString().split(/\\s+/).filter(c=>/card|preview|step|item/.test(c)).slice(0,1).join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(card);
  }
  for (const [key, cards] of groups) {
    if (cards.length < 2) continue;
    const offs = [], rows = new Set();
    for (const c of cards) {
      const cr = c.getBoundingClientRect();
      rows.add(Math.round(cr.top / 8));
      const h = c.querySelector('h1,h2,h3,h4,.bcard__name,.landing-preview__title,.pkg-card__title,.howto-step__t');
      if (h && vis(h)) offs.push(Math.round(h.getBoundingClientRect().top - cr.top));
    }
    if (rows.size > 1) continue;  // only compare cards on one row
    if (offs.length >= 2) {
      const spread = Math.max(...offs) - Math.min(...offs);
      if (spread > 10) push('uneven', cards[0], cards[0].parentElement, 'title top varies ' + spread + 'px across ' + offs.length + ' cards in a row [' + offs.join(',') + ']', key);
    }
    // THE FOOT OF THE CARD, TOO. Comparing only the title missed the defect
    // that is actually visible in a grid of cards: the link, the price or the
    // status following a note of whatever length instead of sitting on one
    // line across the row. The titles can agree perfectly while the calls to
    // action sit at three different heights.
    // ONLY an action or a status line, never a paragraph: three steps whose
    // descriptions run to one, two and two lines end at three different
    // points because that is how prose sets, and flagging that would be
    // asking for "identical content heights if their content differs", which
    // is the opposite of the job.
    const feet = [];
    for (const c of cards) {
      const cr = c.getBoundingClientRect();
      const last = [...c.querySelectorAll('*')].filter(e => {
        if (!vis(e)) return false;
        let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.nodeValue;
        if (!t.trim()) return false;
        if (getComputedStyle(e).position === 'absolute') return false;
        return /^(a|button)$/i.test(e.tagName) ||
               /(^|[\s_-])(go|cta|hint|link|price|avail|availability|foot|action|tag)([\s_-]|$)/i.test((e.className || '').toString());
      }).pop();
      if (last) feet.push(Math.round(cr.bottom - last.getBoundingClientRect().bottom));
    }
    if (feet.length >= 2) {
      const fs = Math.max(...feet) - Math.min(...feet);
      if (fs > 8) push('uneven', cards[0], cards[0].parentElement, 'last line sits ' + fs + 'px apart across ' + feet.length + ' cards in a row [' + feet.join(',') + ' from the foot]', key);
    }
  }

  return { defects: out, scanned: { leaves: leaves.length, cards: byCard.size, groups: [...groups.values()].filter(g=>g.length>1).length } };
})()`;

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------
// Entrance animations are measured at their END state. A paused or
// mid-flight fade reports opacity 0, which made a fully rendered tour page
// look like a surface that never opened. Finishing every animation and
// killing transition durations is what makes a layout reading repeatable.
const settle = async () => { await evalJS(`(() => {
  let st = document.getElementById('__tf_settle');
  if (!st) { st = document.createElement('style'); st.id = '__tf_settle';
    st.textContent = '*,*::before,*::after{transition-duration:0s!important;animation-duration:0s!important;animation-delay:0s!important;}';
    document.head.appendChild(st); }
  for (const a of document.getAnimations()) { try { a.finish(); } catch (e) { try { a.cancel(); } catch (e2) {} } }
  void document.body.offsetHeight;
  return document.getAnimations().filter(a => a.playState === 'running').length;
})()`); await sleep(260); };

// The brief names the cases that must display properly -- "Ho Chi Minh City,
// Vietnam" and friends. Rather than take that on faith, put the longest of
// them into every card title and ask the layout again.
const LONG = ["Ho Chi Minh City, Vietnam", "Amsterdam, Netherlands", "Bangkok, Thailand"];
const stress = async () => { if (!STRESS) return; await evalJS(`(() => {
  const sels = ['.landing-preview__title','.bcard__name','.tz-card__name','.pkg-card__title',
                '.howto-step__t','.timeline__route','.day-modal__title','.dest-item__name','.tz-card__region'];
  let i = 0;
  for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
    const t = el.querySelector('.i18n') || el;
    t.textContent = ${JSON.stringify(LONG)}[i++ % 3];
  }
  return i;
})()`); await sleep(400); };

const click = (sel) => evalJS(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(e){e.click(); return true;} return false;})()`);
const esc = () => evalJS(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);

// Each surface says what must be on screen once it is open. A surface that
// does not open is a FAIL, not "clean" -- the first run of this tool happily
// reported eight clean surfaces while never leaving the homepage.
const SURFACES = [
  { id: "home", expect: ".hero-intro__title", open: async () => {} },
  { id: "browse", expect: ".bcard", open: async () => { await click("[data-open-browse]"); await sleep(1500); },
    close: async () => { await esc(); await sleep(700); } },
  { id: "howto", expect: ".howto-step", open: async () => { await click("[data-open-howto]"); await sleep(1300); },
    close: async () => { await esc(); await sleep(700); } },
  { id: "planner", expect: ".planner__step", open: async () => { await click("[data-open-planner]"); await sleep(1800); },
    close: async () => { await esc(); await sleep(900); } },
  { id: "thailand", expect: ".tz-card__name", open: async () => { await click('.dest-item[data-country="thailand"]'); await sleep(7000); },
    close: async () => { await click(".site-top__brand"); await sleep(6500); } },
  { id: "th-cards", expect: ".landing-preview__title",
    open: async () => { await click('.dest-item[data-country="thailand"]'); await sleep(7000);
      await evalJS("(()=>{const g=document.querySelector('.tour-cards-grid'); if(g) g.scrollIntoView({block:'center',behavior:'instant'});})()"); await sleep(900); },
    close: async () => { await click(".site-top__brand"); await sleep(6500); } },
  { id: "departure", expect: ".departure-panel",
    open: async () => { await click('.dest-item[data-country="thailand"]'); await sleep(7000);
      await click(".tour-card--comfort"); await sleep(1800); },
    close: async () => { await esc(); await sleep(700); await click(".site-top__brand"); await sleep(6500); } },
  { id: "netherlands", expect: ".pkg-card__title", open: async () => { await click('.dest-item[data-country="netherlands"]'); await sleep(7000); },
    close: async () => { await click(".site-top__brand"); await sleep(6500); } },
  // The tour pages are reached by hash -- clicking a card opens the departure
  // modal first, which is why a click-driven run never got here.
  { id: "tour-comfort", expect: ".tour-hero__title, #tour-hero-title, .timeline__route", nav: "/#tur" },
  { id: "tour-backpack", expect: ".tour-hero", nav: "/#tur-backpacking" },
  { id: "tour-private", expect: ".tour-hero", nav: "/#tur-private" },
  // The modal has to be OPEN, not merely present: an expect of
  // ".day-modal__title" alone passed on a page where no day card exists.
  { id: "day-modal", expect: "body.day-modal-open .day-modal__title", nav: "/#tur-backpacking",
    open: async () => { await click(".timeline__card"); await sleep(1500); } },
  // The card-first page. ?view=cards forces html.gz-simple, and in a narrow
  // window html.gz-phone with it -- the phone card layout has its own body
  // overlay, its own type scale and its own footer, none of which the
  // cinematic page ever shows, so it has to be asked for explicitly.
  { id: "cards-page", expect: ".landing-preview__title", nav: "/?view=cards" },
  // Every tab on the tour page -- accommodation, flights, the information
  // panels -- in one page load rather than six.
  { id: "tour-tab", expect: ".tab-panel.is-active", nav: "/#tur",
    steps: (async () => (await evalJS("document.querySelectorAll('[data-tab]').length")) || 0),
    step: async (i) => {
      await evalJS(`(()=>{const t=document.querySelectorAll('[data-tab]'); if(t[${i}]) t[${i}].click();})()`);
      await sleep(800);
      return await evalJS("(()=>{const t=document.querySelector('[data-tab].is-active,[data-tab][aria-selected=\"true\"]'); return (t&&t.textContent.trim().slice(0,16))||'tab'+" + i + ";})()");
    } },
];

const rows = [];
let misses = 0;
try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));" });

  for (const vp of VPS) {
    await send("Emulation.setDeviceMetricsOverride", { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: vp.w < 768 });
    await send("Page.navigate", { url: `http://localhost:${PORT}/` });
    await sleep(14000);
    console.log(`\n===== ${vp.label} =====`);
    const run = SURFACES.filter(x => !ONLY.length || ONLY.includes(x.id));
    for (let si = 0; si < run.length; si++) {
      const s = run[si], nextIsNav = !!(run[si + 1] && run[si + 1].nav);
      if (s.nav) {
        await send("Page.navigate", { url: `http://localhost:${PORT}${s.nav}` });
        await sleep(12000);
      }
      if (s.open) await s.open();
      const nSteps = s.steps ? await s.steps() : 1;
      for (let stepI = 0; stepI < Math.max(1, nSteps); stepI++) {
        const stepName = s.step ? await s.step(stepI) : null;
        const sid = stepName ? `${s.id}:${stepName}` : s.id;
        await stress();
        await settle();
        if (EVAL) { console.log(`--- ${vp.label} ${sid} ---`);
          console.log(JSON.stringify(await evalJS(EVAL), null, 1)); }
        // ANY match visible, not the first one in the DOM. The card-first
        // page keeps a hidden placeholder card ahead of the real ones, so
        // querySelector handed the gate a 0x0 title and the whole phone
        // layout went unmeasured.
        const live = await evalJS(`(()=>{const els=document.querySelectorAll(${JSON.stringify(s.expect)});
          if(!els.length) return 'missing';
          for (const e of els) {
            try { if (e.checkVisibility({opacityProperty:true,visibilityProperty:true})) return 'ok'; }
            catch(err){ if (e.getClientRects().length) return 'ok'; }
          }
          return 'invisible';})()`);
        if (live !== "ok") {
          console.log(`  MISS ${sid.padEnd(22)} ${s.expect} is ${live} -- surface did not open, nothing measured`);
          misses++;
          continue;
        }
        const res = (await evalJS(PROBE)) || { defects: [], scanned: {} };
        const found = res.defects || [];
        for (const f of found) rows.push({ vp: vp.label, surface: sid, ...f });
        const counts = {};
        for (const f of found) counts[f.kind] = (counts[f.kind] || 0) + 1;
        await shoot(SHOTS, `${vp.label}-${sid.replace(/[^\w.-]+/g, "_")}`);
        const sc = res.scanned || {};
        console.log(`  ${found.length ? "   " : "ok "} ${sid.padEnd(22)} ${String(sc.leaves).padStart(4)} text els, ${String(sc.cards).padStart(3)} cards  ${found.length ? Object.entries(counts).map(([k, v]) => k + " " + v).join("  ") : "clean"}`);
      }
      if (s.close) await s.close();
      if (s.nav && !nextIsNav) { await send("Page.navigate", { url: `http://localhost:${PORT}/` }); await sleep(13000); }
    }
  }

  // ---- report ----
  console.log("\n===== DEFECTS =====");
  const key = (r) => [r.kind, r.card, r.el, r.detail.replace(/\d+/g, "#")].join("|");
  const grouped = new Map();
  for (const r of rows) {
    const k = key(r);
    if (!grouped.has(k)) grouped.set(k, { ...r, where: [] });
    grouped.get(k).where.push(r.vp + "/" + r.surface);
  }
  const order = { clip: 0, offscreen: 1, escape: 2, overlap: 3, ellipsis: 4, 'ua-margin': 5, low: 6, uneven: 7 };
  const sorted = [...grouped.values()].sort((a, b) => (order[a.kind] - order[b.kind]) || a.card.localeCompare(b.card));
  for (const g of sorted) {
    const w = [...new Set(g.where)];
    console.log(`  ${g.kind.toUpperCase().padEnd(9)} ${g.card.padEnd(26)} ${g.el.padEnd(28)} ${g.detail}`);
    console.log(`            "${g.text}"   [${w.length > 6 ? w.length + " places" : w.join(" ")}]`);
  }
  console.log(`\n  ${rows.length} defect instances, ${grouped.size} distinct` + (misses ? `, ${misses} SURFACES NOT MEASURED` : ""));
} finally { ws.close(); proc.kill(); }
