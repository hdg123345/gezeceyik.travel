// The camera. Holds WHERE we are looking, never HOW anything is drawn.
//
// State is (lon, lat, zoom). zoom is the same quantity the old engine used --
// the projection spans 6.5/zoom radians of longitude -- so existing per-country
// zoom values carry over unchanged and the framing stays identical.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// Mercator y, in radians, clamped to the usable band.
export const latToY = lat => Math.log(Math.tan(Math.PI / 4 + clamp(lat, -85, 85) * Math.PI / 360));
export const yToLat = y => (Math.atan(Math.exp(y)) - Math.PI / 4) * 360 / Math.PI;

export function createCamera(initial) {
  let cur = { lon: 0, lat: 20, zoom: 1, ...(initial || {}) };
  let from = null, to = null, t0 = 0, dur = 0, ease = null, onDone = null;

  // expo-out: leaves quickly, glides into the final frame. Same shape as the
  // old engine's shot easing, so the flight FEELS the same.
  const easeOut = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);

  return {
    get() { return { ...cur }; },
    set(v) { cur = { ...cur, ...v }; from = to = null; },
    get moving() { return to !== null; },

    // `now` is the clock the caller is on. It MUST be passed by anything that
    // can also drive tick() with a virtual clock: stamping t0 from
    // performance.now() while tick() is fed an older virtual time makes t
    // negative, and the flight then never converges -- measured at 400 frames
    // of a 900 ms move still short of the target.
    flyTo(target, ms, done, now) {
      // A new flight replacing one in progress must SETTLE the old one. Without
      // this, interrupting a move (reverse out of a country mid-flight, or
      // clicking a second destination) left the previous enter()'s promise
      // pending for ever, and any caller awaiting it hung.
      if (onDone) { const stale = onDone; onDone = null; stale({ interrupted: true }); }
      from = { ...cur };
      // Interpolate in Mercator Y and log(zoom): constant perceived speed
      // rather than a rush at one end.
      to = { lon: target.lon, lat: target.lat, zoom: target.zoom };
      t0 = now == null ? performance.now() : now; dur = Math.max(1, ms || 1800);
      ease = easeOut; onDone = done || null;
    },

    // Returns true while the camera still needs frames.
    tick(now) {
      if (!to) return false;
      const t = clamp((now - t0) / dur, 0, 1);
      const k = ease(t);
      // shortest way round the globe
      let dLon = to.lon - from.lon;
      if (dLon > 180) dLon -= 360; else if (dLon < -180) dLon += 360;
      const y0 = latToY(from.lat), y1 = latToY(to.lat);
      cur.lon = from.lon + dLon * k;
      cur.lat = yToLat(y0 + (y1 - y0) * k);
      cur.zoom = Math.exp(Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * k);
      if (t >= 1) { to = from = null; const d = onDone; onDone = null; if (d) d(); return false; }
      return true;
    }
  };
}
