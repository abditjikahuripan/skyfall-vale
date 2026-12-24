// SKYFALL VALE — world generation: a seeded voxel vale with biomes, a river,
// villages, a crystal city, floating isles and quest landmarks.
// Everything is procedural and deterministic: the same seed always builds
// the same vale, so the minimap always matches the world you fly over.

export const MAP = 512;            // heightmap is MAP x MAP cells
export const WATER = 14;           // water level height
export const SEED = 20261224;

// --- deterministic RNG + value noise ---------------------------------------
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noiseGrid(rng, cells) {
  const g = new Float32Array((cells + 1) * (cells + 1));
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return (x, y) => {
    const fx = x * cells, fy = y * cells;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const w = cells + 1;
    const a = g[iy * w + ix], b = g[iy * w + ix + 1];
    const c = g[(iy + 1) * w + ix], d = g[(iy + 1) * w + ix + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function fbm(rng, octaves) {
  const layers = octaves.map(([cells, amp]) => [noiseGrid(rng, cells), amp]);
  const total = layers.reduce((s, [, a]) => s + a, 0);
  return (x, y) => layers.reduce((s, [n, a]) => s + n(x, y) * a, 0) / total;
}

// --- landmarks: fixed, named places the route and quests point at ----------
export const PLACES = [
  { id: 'emberfall', name: 'Emberfall Village', x: 128, y: 356, kind: 'village' },
  { id: 'willowmere', name: 'Willowmere', x: 262, y: 300, kind: 'village' },
  { id: 'stonehollow', name: 'Stonehollow', x: 150, y: 150, kind: 'village' },
  { id: 'crystal', name: 'Aurelith, Crystal City', x: 392, y: 118, kind: 'city' },
  { id: 'windmill', name: 'Old Windmill', x: 205, y: 392, kind: 'windmill' },
  { id: 'eldertree', name: 'The Elder Tree', x: 320, y: 220, kind: 'tree' },
  { id: 'gate', name: 'Gate of Dawn', x: 392, y: 92, kind: 'gate' },
  { id: 'falls', name: 'Mistfall Isles', x: 96, y: 210, kind: 'isles' },
];

export const ISLES = [
  { x: 96, y: 210, h: 118, r: 26 }, { x: 140, y: 176, h: 132, r: 17 },
  { x: 330, y: 150, h: 126, r: 20 }, { x: 452, y: 240, h: 112, r: 15 },
  { x: 240, y: 96, h: 140, r: 13 },
];

// --- terrain ----------------------------------------------------------------
export function buildWorld() {
  const rng = mulberry(SEED);
  const hills = fbm(rng, [[4, 1], [8, 0.55], [16, 0.3], [32, 0.16], [64, 0.08]]);
  const moist = fbm(rng, [[6, 1], [12, 0.5], [24, 0.25]]);
  const ridge = fbm(rng, [[5, 1], [10, 0.5]]);
  const height = new Float32Array(MAP * MAP);
  const color = new Uint8ClampedArray(MAP * MAP * 3);
  const riverX = (y) => 256 + Math.sin(y * 0.011) * 74 + Math.sin(y * 0.004 + 2) * 40;

  for (let y = 0; y < MAP; y++) {
    for (let x = 0; x < MAP; x++) {
      const u = x / MAP, v = y / MAP;
      const dx = u - 0.5, dy = v - 0.5;
      const island = Math.max(0, 1 - Math.hypot(dx, dy) * 2.05);
      let h = hills(u, v) * 62 * Math.pow(island, 0.7);
      // a mountain spine running north-west to the crystal city
      const spine = Math.exp(-Math.pow((x * 0.62 + y * 0.78 - 300) / 52, 2));
      h += spine * (26 + ridge(u, v) * 34) * island;
      h += Math.exp(-((x - 392) ** 2 + (y - 118) ** 2) / 2600) * 30; // city mesa
      h += Math.exp(-((x - 128) ** 2 + (y - 356) ** 2) / 1800) * -6; // village vale
      // carve the river
      const rd = Math.abs(x - riverX(y));
      if (rd < 15) h = Math.min(h, WATER - 3 + rd * 0.85);
      h = Math.max(2, h);
      height[y * MAP + x] = h;
    }
  }

  const sun = { x: -0.72, y: -0.35 }; // sunset from the west
  for (let y = 0; y < MAP; y++) {
    for (let x = 0; x < MAP; x++) {
      const i = y * MAP + x;
      const h = height[i];
      const hx = height[y * MAP + Math.min(MAP - 1, x + 1)] - h;
      const hy = height[Math.min(MAP - 1, y + 1) * MAP + x] - h;
      const slope = Math.hypot(hx, hy);
      const m = moist(x / MAP, y / MAP);
      const shade = Math.max(0.55, Math.min(1.25, 1 + (hx * sun.x + hy * sun.y) * 0.16));
      let r, g, b;
      if (h <= WATER + 0.4) { r = 38; g = 118; b = 168; }                    // river / lake
      else if (h < WATER + 2.2) { r = 232; g = 205; b = 150; }              // sand shore
      else if (h > 74) { r = 244; g = 240; b = 248; }                       // snow caps
      else if (h > 56 || slope > 2.6) { r = 128; g = 116; b = 138; }        // rock
      else if (m > 0.58 && h < 48) { r = 34; g = 104; b = 66; }             // pine forest
      else if (m > 0.46) { r = 74; g = 160; b = 84; }                       // meadow
      else { r = 128; g = 186; b = 92; }                                    // sunlit grass
      // crystal flats glitter near the city mesa
      const dc = Math.hypot(x - 392, y - 118);
      if (dc < 58 && h > WATER + 2 && ((x * 7 + y * 13) % 23 === 0)) { r = 120; g = 230; b = 240; }
      // sunset warmth baked into west-facing light
      color[i * 3] = Math.min(255, r * shade * 1.07);
      color[i * 3 + 1] = Math.min(255, g * shade);
      color[i * 3 + 2] = Math.min(255, b * shade * 0.94);
    }
  }
  return { height, color, riverX };
}

export function groundAt(world, x, y) {
  const ix = Math.max(0, Math.min(MAP - 1, Math.floor(x)));
  const iy = Math.max(0, Math.min(MAP - 1, Math.floor(y)));
  return world.height[iy * MAP + ix];
}

// Trees, houses and rocks scattered once, seeded, kept off water and paths.
export function scatterProps(world) {
  const rng = mulberry(SEED ^ 0x9e37);
  const props = [];
  for (let n = 0; n < 2600 && props.length < 900; n++) {
    const x = 14 + rng() * (MAP - 28), y = 14 + rng() * (MAP - 28);
    const h = groundAt(world, x, y);
    if (h < WATER + 2.5 || h > 66) continue;
    if (PLACES.some((p) => Math.hypot(p.x - x, p.y - y) < 17)) continue;
    const kind = h > 50 ? 'rock' : (rng() < 0.82 ? 'pine' : 'oak');
    props.push({ kind, x, y, h, s: 0.75 + rng() * 0.9, lean: (rng() - 0.5) * 0.14 });
  }
  // village houses ring each settlement
  for (const p of PLACES.filter((q) => q.kind === 'village')) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rng() * 0.4;
      const d = 7 + rng() * 8;
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      props.push({ kind: 'house', x, y, h: groundAt(world, x, y), s: 0.9 + rng() * 0.5, lean: 0, roof: i % 3 });
    }
  }
  return props;
}
