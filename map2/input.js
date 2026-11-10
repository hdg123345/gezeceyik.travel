// PHASE 2 — pointer interaction. Drag pans, wheel zooms, both anchored so the
// geography under the cursor stays under the cursor.
//
// Deliberately NOT a pointer-move tracker: there is no hover state, no raycast
// per frame, no listener that fires while nothing is being dragged. `onChange`
// is the only way this module can cause a frame.
import { unproject, latToY, yToLat, SPAN } from "./project.js";

export function createInput(el, cam, onChange, opts = {}) {
  const minZoom = opts.minZoom || 0.85, maxZoom = opts.maxZoom || 240;
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  const size = () => [el.clientWidth, el.clientHeight];

  function down(e) {
    if (e.button !== 0) return;
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    el.setPointerCapture(e.pointerId);
    el.style.cursor = "grabbing";
  }
  function move(e) {
    if (!dragging) return;
    const [w, h] = size();
    const radPerPx = (SPAN / cam.get().zoom) / w;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    lastX = e.clientX; lastY = e.clientY;
    const c = cam.get();
    cam.set({
      lon: c.lon - dx * radPerPx * 180 / Math.PI,
      lat: yToLat(latToY(c.lat) + dy * radPerPx)       // screen y is down
    });
    onChange();
  }
  function up(e) {
    if (!dragging) return;
    dragging = false; el.style.cursor = "grab";
    try { el.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved < 4 && opts.onClick) {
      const r = el.getBoundingClientRect();
      opts.onClick(e.clientX - r.left, e.clientY - r.top);
    }
  }
  function wheel(e) {
    e.preventDefault();
    const [w, h] = size();
    const r = el.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const c = cam.get();
    const before = unproject(c, px, py, w, h);
    const k = Math.exp(-e.deltaY * 0.0016);
    const zoom = Math.min(maxZoom, Math.max(minZoom, c.zoom * k));
    const after = unproject({ ...c, zoom }, px, py, w, h);
    cam.set({
      zoom,
      lon: c.lon + (before.lon - after.lon),
      lat: yToLat(latToY(c.lat) + (latToY(before.lat) - latToY(after.lat)))
    });
    onChange();
  }

  el.style.cursor = "grab";
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", wheel, { passive: false });

  return {
    get dragging() { return dragging; },
    destroy() {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.style.cursor = "";
    }
  };
}
