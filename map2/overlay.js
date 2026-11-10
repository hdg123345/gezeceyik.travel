// PHASE 5 — everything drawn ON the terrain: city names, destination markers,
// landmark illustrations, travel routes and the aeroplane.
//
// A single 2D canvas over the GL canvas. The old engine used live SVG DOM for
// all of this -- 46 <svg> landmark groups each running a CSS keyframe forever,
// plus d3-geo regenerating path strings on every camera commit. That is where
// its 13% CPU and its 235-617 ms long tasks came from, and it ran whether or
// not anything had moved.
//
// Here: no DOM per feature, no layout, no per-feature animation. One clear and
// one pass of fillText/drawImage, on frames the camera was going to render
// anyway. Landmarks are rasterised ONCE at load and blitted.
import { project } from "./project.js";
import { ICONS, POINTS } from "./art.js";
import { ORIGIN } from "./countries.js";

const INK = "#f6ecd8";
const FONT = '"Libre Baskerville", "Iowan Old Style", Georgia, serif';
const ACCENT = "#d99b74";
const ROUTE = "rgba(217,155,116,0.72)";
const ICON_W = 41, ICON_H = 45;   // the old engine's sizes, unchanged

// Rasterise the 46 illustrations once. Returns a map key -> HTMLImageElement.
// Done at 2x so they stay sharp on retina, drawn back at logical size.
export function loadArt(scale = 2) {
  const out = {};
  const jobs = Object.keys(ICONS).map(key => new Promise(resolve => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 24" ' +
      'width="' + ICON_W * scale + '" height="' + ICON_H * scale + '">' + ICONS[key] + '</svg>';
    const img = new Image();
    img.onload = () => { out[key] = img; resolve(); };
    img.onerror = () => resolve();                      // a missing icon is not fatal
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }));
  return Promise.all(jobs).then(() => out);
}

export function createOverlay(canvas) {
  const ctx = canvas.getContext("2d");
  let art = null;
  loadArt().then(a => { art = a; });

  return {
    get artReady() { return art !== null; },
    get artCount() { return art ? Object.keys(art).length : 0; },

    // cam: {lon,lat,zoom}; w/h in CSS px; dpr for the backing store.
    // state: { country, lang, landmarks, labels, markers, route, planeT }
    draw(cam, w, h, dpr, state) {
      const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const C = state.country;
      const lang = state.lang || "tr";
      const P = (lon, lat) => project(cam, lon, lat, w, h);
      const onScreen = p => p.x > -140 && p.x < w + 140 && p.y > -120 && p.y < h + 120;

      // --- travel route + aeroplane (drawn under everything else)
      if (state.route && state.route.to) {
        drawRoute(ctx, P, state.route, state.planeT, w, h);
      }

      // --- landmark illustrations: world scale only, where they read
      if (state.landmarks && art && C.landmarks) {
        for (const p of POINTS) {
          const img = art[p.icon];
          if (!img) continue;
          const s = P(p.lonlat[0], p.lonlat[1]);
          if (!onScreen(s)) continue;
          // centred on the city's longitude, STANDING on its latitude --
          // the old engine's `x - W/2, y - H + 2`, kept exactly
          ctx.drawImage(img, s.x - ICON_W / 2, s.y - ICON_H + 2, ICON_W, ICON_H);
        }
      }

      // --- city names
      if (state.labels) {
        const size = C.key === "world" ? 9.6 : 11.4;
        ctx.font = "400 " + size + "px " + FONT;
        if ("letterSpacing" in ctx) ctx.letterSpacing = "0.1em";
        ctx.textBaseline = "middle";
        for (const c of C.cities) {
          const s = P(c.ll[0], c.ll[1]);
          if (!onScreen(s)) continue;
          const text = (c[lang] || c.en).toUpperCase();
          const left = c.side === "left";
          ctx.textAlign = left ? "right" : "left";
          const dx = left ? -7 : 7;
          const lead = c.lead || c.tier === 1;
          label(ctx, text, s.x + dx, s.y, lead);
          dot(ctx, s.x, s.y, lead ? 2.4 : 1.8, lead ? ACCENT : "rgba(246,236,216,0.85)");
        }
        if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      }

      // --- destination markers: the cities that have a card
      if (state.markers && C.markers) {
        for (const m of C.markers) {
          const s = P(m.ll[0], m.ll[1]);
          if (!onScreen(s)) continue;
          ring(ctx, s.x, s.y);
        }
      }
    },

    // Which destination marker is under this point? Integration uses it to open
    // a card; nothing is tracked per pointer-move, it is asked on click only.
    hitTest(cam, w, h, px, py, country, r = 16) {
      for (const m of (country.markers || [])) {
        const s = project(cam, m.ll[0], m.ll[1], w, h);
        if ((s.x - px) ** 2 + (s.y - py) ** 2 < r * r) return m;
      }
      return null;
    },

    clear() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  };
}

function label(ctx, text, x, y, lead) {
  ctx.save();
  ctx.shadowColor = "rgba(8,6,4,0.95)";
  ctx.shadowBlur = 4;
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "rgba(8,6,4,0.55)";
  ctx.strokeText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = lead ? "#ffffff" : INK;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function dot(ctx, x, y, r, fill) {
  ctx.save();
  ctx.shadowColor = "rgba(8,6,4,0.9)"; ctx.shadowBlur = 3;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  ctx.restore();
}

function ring(ctx, x, y) {
  ctx.save();
  ctx.shadowColor = "rgba(8,6,4,0.9)"; ctx.shadowBlur = 5;
  ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.2832); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.2832); ctx.fillStyle = ACCENT; ctx.fill();
  ctx.restore();
}

// A route is a quadratic arc bowed toward the pole, the way an atlas draws a
// flight. `t` in 0..1 is where the aeroplane sits; null hides it.
function drawRoute(ctx, P, route, t, w, h) {
  const a = P(ORIGIN.lonlat[0], ORIGIN.lonlat[1]);
  const b = P(route.to[0], route.to[1]);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // bow perpendicular to the chord, always toward the top of the screen
  const bow = Math.min(len * 0.16, 150);
  const cx = mx + (-dy / len) * bow * (dx >= 0 ? 1 : -1);
  const cy = my + (dx / len) * bow * (dx >= 0 ? 1 : -1);

  ctx.save();
  ctx.strokeStyle = ROUTE; ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 5]);
  ctx.shadowColor = "rgba(8,6,4,0.8)"; ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  dot(ctx, a.x, a.y, 3, ACCENT);
  dot(ctx, b.x, b.y, 3, ACCENT);

  if (t != null) {
    const q = 1 - t;
    const px = q * q * a.x + 2 * q * t * cx + t * t * b.x;
    const py = q * q * a.y + 2 * q * t * cy + t * t * b.y;
    const tx = 2 * (q * (cx - a.x) + t * (b.x - cx));
    const ty = 2 * (q * (cy - a.y) + t * (b.y - cy));
    plane(ctx, px, py, Math.atan2(ty, tx));
  }
  ctx.restore();
}

function plane(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.shadowColor = "rgba(8,6,4,0.9)"; ctx.shadowBlur = 4;
  ctx.fillStyle = "#f6ecd8";
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-2, 3.4); ctx.lineTo(-5.5, 3.4); ctx.lineTo(-3.6, 0.9);
  ctx.lineTo(-6.6, 0.9); ctx.lineTo(-8.4, 2.6); ctx.lineTo(-9.4, 2.6); ctx.lineTo(-8.6, 0);
  ctx.lineTo(-9.4, -2.6); ctx.lineTo(-8.4, -2.6); ctx.lineTo(-6.6, -0.9); ctx.lineTo(-3.6, -0.9);
  ctx.lineTo(-5.5, -3.4); ctx.lineTo(-2, -3.4);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
