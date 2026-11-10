// PHASE 3 — geographic data. ONE table; the engine holds no per-country logic.
//
// Every coordinate here was lifted from the existing site's own verified data
// (maps/*-detail.json cities, the DESTS_* card tables, the CITY_LABELS world
// list). Nothing is copied between countries and nothing is invented.
//
// The old engine fetched 0.5-1.5 MB of province/river GeoJSON per country to
// draw vectors with d3-geo -- which is where its 13% CPU and its 235-617 ms
// long tasks went. The new renderer samples a satellite tile in the shader, so
// the only per-country data it needs is the city list below: ~700 bytes, no
// fetch at all.

// Where every journey departs from. Used as the route origin.
export const ORIGIN = { key: "istanbul", lonlat: [28.9784, 41.0082], tr: "İstanbul", en: "Istanbul" };

// World-view labels (index.html CITY_LABELS, verbatim).
export const WORLD_CITIES = [
  { ll: [-0.1278, 51.5074], tr: "Londra", en: "London" },
  { ll: [2.3522, 48.8566], tr: "Paris", en: "Paris" },
  { ll: [13.405, 52.52], tr: "Berlin", en: "Berlin" },
  { ll: [37.6173, 55.7558], tr: "Moskova", en: "Moscow" },
  { ll: [28.9784, 41.0082], tr: "İstanbul", en: "Istanbul", lead: true },
  { ll: [2.1734, 41.3851], tr: "Barselona", en: "Barcelona" },
  { ll: [10.7522, 59.9139], tr: "Oslo", en: "Oslo" },
  { ll: [-74.006, 40.7128], tr: "New York", en: "New York" },
  { ll: [-118.2437, 34.0522], tr: "Los Angeles", en: "Los Angeles" },
  { ll: [-75.4794, 10.391], tr: "Cartagena", en: "Cartagena" },
  { ll: [-77.0428, -12.0464], tr: "Lima", en: "Lima" },
  { ll: [-43.1729, -22.9068], tr: "Rio de Janeiro", en: "Rio de Janeiro" },
  { ll: [-58.3816, -34.6037], tr: "Buenos Aires", en: "Buenos Aires" },
  { ll: [-7.9811, 31.6295], tr: "Marakeş", en: "Marrakech" },
  { ll: [31.2357, 30.0444], tr: "Kahire", en: "Cairo" },
  { ll: [3.3792, 6.5244], tr: "Lagos", en: "Lagos" },
  { ll: [36.8219, -1.2921], tr: "Nairobi", en: "Nairobi" },
  { ll: [18.4241, -33.9249], tr: "Cape Town", en: "Cape Town" },
  { ll: [55.2708, 25.2048], tr: "Dubai", en: "Dubai" },
  { ll: [100.5018, 13.7563], tr: "Bangkok", en: "Bangkok", lead: true },
  { ll: [103.8198, 1.3521], tr: "Singapur", en: "Singapore" },
  { ll: [120.9842, 14.5995], tr: "Manila", en: "Manila" },
  { ll: [121.4737, 31.2304], tr: "Şanghay", en: "Shanghai" },
  { ll: [139.6503, 35.6762], tr: "Tokyo", en: "Tokyo" },
  { ll: [151.2093, -33.8688], tr: "Sidney", en: "Sydney" }
];

// The whole illustrated world, baked once by tools/make-illustrated-world.mjs.
// 371 kB for what the old engine recomputed from topojson on every camera move.
export const ILLUSTRATED = "/illustrated-world.png";

export const COUNTRIES = {
  world: {
    key: "world", label: { tr: "Dünya", en: "World" },
    camera: { lon: 10, lat: 22, zoom: 1.0 },
    texture: "/world-terrain-map.jpg?v=4",
    cities: WORLD_CITIES,
    landmarks: true,          // the 46 illustrated icons only show at world scale
    markers: []
  },

  netherlands: {
    key: "netherlands", label: { tr: "Hollanda", en: "Netherlands" },
    camera: { lon: 5.0, lat: 52.2, zoom: 26.0 },
    texture: "/maps/netherlands.jpg?v=3",
    bounds: [-5.5, 11.5, 48, 56],          // lon0, lon1, lat0, lat1 of the tile
    extent: [3.3, 7.3, 50.7, 53.6],
    fill: 0.59,                           // share of the viewport the extent fills        // the country's own geographic extent
    cities: [
      { ll: [4.27, 52.08], tr: "Lahey", en: "The Hague" },
      { ll: [4.9147, 52.3519], tr: "Amsterdam", en: "Amsterdam" },
      { ll: [4.478, 51.9219], tr: "Rotterdam", en: "Rotterdam" },
      { ll: [5.12, 52.1003], tr: "Utrecht", en: "Utrecht" },
      { ll: [5.5, 51.43], tr: "Eindhoven", en: "Eindhoven" },
      { ll: [4.63, 52.3804], tr: "Haarlem", en: "Haarlem" },
      { ll: [6.58, 53.2204], tr: "Groningen", en: "Groningen" },
      { ll: [5.923, 51.988], tr: "Arnhem", en: "Arnhem" },
      { ll: [5.3167, 51.6833], tr: "Den Bosch", en: "'s-Hertogenbosch" },
      { ll: [5.7834, 53.2504], tr: "Leeuwarden", en: "Leeuwarden" },
      { ll: [5.677, 50.853], tr: "Maastricht", en: "Maastricht" },
      { ll: [6.097, 52.524], tr: "Zwolle", en: "Zwolle" }
    ],
    markers: [                              // cities that have a destination card
      { ll: [4.9, 52.37], tr: "Amsterdam", en: "Amsterdam" },
      { ll: [4.48, 51.92], tr: "Rotterdam", en: "Rotterdam" }
    ]
  },

  thailand: {
    key: "thailand", label: { tr: "Tayland", en: "Thailand" },
    camera: { lon: 100.5, lat: 13.5, zoom: 8.0 },
    texture: "/maps/thailand.jpg",
    bounds: [60, 128, -9, 34],
    extent: [97.3, 105.7, 5.6, 20.5],
    fill: 0.59,                           // share of the viewport the extent fills
    cities: [
      { ll: [100.5147, 13.7519], tr: "Bangkok", en: "Bangkok", tier: 1 },
      { ll: [98.98, 18.8], tr: "Chiang Mai", en: "Chiang Mai", tier: 1 },
      { ll: [98.3815, 7.8765], tr: "Phuket", en: "Phuket", tier: 1, side: "left" },
      { ll: [98.912, 8.052], tr: "Krabi", en: "Krabi" },
      { ll: [100.8825, 12.9276], tr: "Pattaya", en: "Pattaya" },
      { ll: [100.0136, 9.512], tr: "Koh Samui", en: "Koh Samui" },
      { ll: [100.5684, 14.3588], tr: "Ayutthaya", en: "Ayutthaya" },
      { ll: [99.9443, 12.5697], tr: "Hua Hin", en: "Hua Hin", tier: 3 },
      { ll: [99.8265, 19.9119], tr: "Chiang Rai", en: "Chiang Rai", tier: 3 },
      { ll: [100.4714, 6.9964], tr: "Hat Yai", en: "Hat Yai", tier: 3 }
    ],
    markers: [
      { ll: [98.39, 7.88], tr: "Phuket", en: "Phuket", side: "left" },
      { ll: [100.5, 13.75], tr: "Bangkok", en: "Bangkok" },
      { ll: [98.98, 18.79], tr: "Chiang Mai", en: "Chiang Mai" }
    ]
  },

  china: {
    key: "china", label: { tr: "Çin", en: "China" },
    camera: { lon: 104, lat: 35, zoom: 5.3 },
    texture: "/maps/china.jpg",
    bounds: [58, 152, 2, 62],
    extent: [73.5, 134.8, 18.2, 53.6],
    fill: 1.14,                           // share of the viewport the extent fills
    cities: [
      { ll: [116.41, 39.9], tr: "Pekin", en: "Beijing" },
      { ll: [121.47, 31.23], tr: "Şanghay", en: "Shanghai" },
      { ll: [108.94, 34.34], tr: "Xi'an", en: "Xi'an" },
      { ll: [104.07, 30.57], tr: "Chengdu", en: "Chengdu", side: "left" },
      { ll: [110.29, 25.27], tr: "Guilin", en: "Guilin" },
      { ll: [120.15, 30.27], tr: "Hangzhou", en: "Hangzhou", tier: 3 },
      { ll: [120.58, 31.3], tr: "Suzhou", en: "Suzhou", tier: 3 },
      { ll: [102.83, 24.88], tr: "Kunming", en: "Kunming", side: "left" },
      { ll: [91.11, 29.65], tr: "Lhasa", en: "Lhasa", side: "left" },
      { ll: [113.26, 23.13], tr: "Guangzhou", en: "Guangzhou" }
    ],
    markers: [
      { ll: [116.41, 39.9], tr: "Pekin", en: "Beijing" },
      { ll: [121.47, 31.23], tr: "Şanghay", en: "Shanghai" },
      { ll: [108.94, 34.34], tr: "Xi'an", en: "Xi'an", side: "left" }
    ]
  }
};

export const DESTINATIONS = ["netherlands", "thailand", "china"];
