// Level recipes and palettes for Lanternfall. Every later depth is larger,
// darker and better guarded, so a wrong turn costs time and safety.
export const VIEW = { width: 1280, height: 800, mazeWidth: 964, sidebarX: 964 };
export const CELL = 54;

export const THEMES = [
  {
    name: "The Verdant Ruins",
    floorA: "#0d2b2a", floorB: "#102f2c", wall: "#17594d", wallTop: "#2b8468",
    wallEdge: "#d7b96a", accent: "#ffd166", fog: "#04100f", guardian: "#b8f1d4",
  },
  {
    name: "The Flooded Vault",
    floorA: "#0a2438", floorB: "#0d2b42", wall: "#14506e", wallTop: "#21789b",
    wallEdge: "#9be7ff", accent: "#7df0ff", fog: "#030d18", guardian: "#c9f4ff",
  },
  {
    name: "The Ember Deep",
    floorA: "#2a1712", floorB: "#321b14", wall: "#6e2b1d", wallTop: "#a34a28",
    wallEdge: "#ffb36b", accent: "#ffcf6e", fog: "#140705", guardian: "#ffd2a1",
  },
  {
    name: "The Violet Hollow",
    floorA: "#211331", floorB: "#28183d", wall: "#4c2a72", wallTop: "#7446a3",
    wallEdge: "#e3b3ff", accent: "#ffb3e6", fog: "#0d0618", guardian: "#f0d4ff",
  },
];

export function levelRecipe(level) {
  const depth = Math.max(1, level);
  return {
    level: depth,
    cols: Math.min(39, 19 + depth * 2),
    rows: Math.min(29, 13 + depth * 2),
    shards: Math.min(6, 2 + Math.ceil(depth / 1)),
    guardians: Math.min(5, Math.floor((depth + 1) / 1)),
    guardianSpeed: 1.55 + depth * 0.16,
    traps: Math.min(18, 2 + depth * 3),
    gems: 8 + depth * 2,
    oil: 2,
    hearts: depth > 1 ? 1 : 0,
    parSeconds: 55 + depth * 28,
    lightRadius: Math.max(250, 345 - depth * 13),
    theme: THEMES[(depth - 1) % THEMES.length],
  };
}

export const SCORE = {
  shard: 250,
  gem: 40,
  oil: 75,
  heart: 100,
  pingReveal: 2,
  escape: 1000,
  heartBonus: 300,
};
