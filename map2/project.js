// The ONE projection. The fragment shader runs the inverse of exactly this, so
// a label drawn here lands on the terrain pixel it names. If these two ever
// disagree the labels drift -- map2.html's "verify projection" test compares
// them against the GPU's own output and fails loudly.
//
// Model: Mercator. The view spans SPAN/zoom radians of longitude across the
// canvas width, which is the same quantity the old engine used, so every
// per-country zoom value carries over and the framing is unchanged.
export const SPAN = 6.5;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const latToY = lat => Math.log(Math.tan(Math.PI / 4 + clamp(lat, -85, 85) * Math.PI / 360));
export const yToLat = y => (Math.atan(Math.exp(y)) - Math.PI / 4) * 360 / Math.PI;

// CSS pixels in, CSS pixels out. w/h are the canvas's CSS size.
export function project(cam, lon, lat, w, h) {
  const radPerPx = (SPAN / cam.zoom) / w;
  let dLon = lon - cam.lon;
  if (dLon > 180) dLon -= 360; else if (dLon < -180) dLon += 360;
  return {
    x: w / 2 + (dLon * Math.PI / 180) / radPerPx,
    y: h / 2 - (latToY(lat) - latToY(cam.lat)) / radPerPx
  };
}

export function unproject(cam, x, y, w, h) {
  const radPerPx = (SPAN / cam.zoom) / w;
  return {
    lon: cam.lon + (x - w / 2) * radPerPx * 180 / Math.PI,
    lat: yToLat(latToY(cam.lat) - (y - h / 2) * radPerPx)
  };
}

// The zoom that makes a geographic extent fill `fill` of the viewport. This is
// what keeps framing correct at every window size instead of a zoom number that
// only happens to work at one.
export function fitZoom(extent, w, h, fill = 0.82) {
  const [lon0, lon1, lat0, lat1] = extent;
  const spanLon = (lon1 - lon0) * Math.PI / 180;
  const spanY = latToY(lat1) - latToY(lat0);
  const zx = SPAN / (spanLon / fill);
  const zy = SPAN / (spanY * (w / h) / fill);
  return Math.min(zx, zy);
}

export const centreOf = ([lon0, lon1, lat0, lat1]) =>
  ({ lon: (lon0 + lon1) / 2, lat: yToLat((latToY(lat0) + latToY(lat1)) / 2) });
