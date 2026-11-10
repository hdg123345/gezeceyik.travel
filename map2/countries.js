// ONE country configuration. The engine holds no per-country logic: changing
// this table is what loads a different destination. Values are the ones the
// existing site already uses, so framing is unchanged.
export const COUNTRIES = {
  world: {
    key: "world", label: { tr: "Dünya", en: "World" },
    camera: { lon: 10, lat: 22, zoom: 1.0 },
    texture: "/world-terrain-map.jpg?v=4"
  },
  netherlands: {
    key: "netherlands", label: { tr: "Hollanda", en: "Netherlands" },
    camera: { lon: 3.0, lat: 52.2, zoom: 26.0 },
    texture: "/maps/netherlands.jpg?v=3",
    // lon0, lon1, lat0, lat1 the texture covers
    bounds: [-5.5, 11.5, 48, 56],
    detail: "/maps/netherlands-detail.json"
  },
  thailand: {
    key: "thailand", label: { tr: "Tayland", en: "Thailand" },
    camera: { lon: 100.5, lat: 13.5, zoom: 8.0 },
    texture: "/maps/thailand.jpg",
    bounds: [60, 128, -9, 34],
    detail: "/maps/thailand-detail.json"
  },
  china: {
    key: "china", label: { tr: "Çin", en: "China" },
    camera: { lon: 104, lat: 35, zoom: 5.3 },
    texture: "/maps/china.jpg",
    bounds: [58, 152, 2, 62],
    detail: "/maps/china-detail.json"
  }
};
