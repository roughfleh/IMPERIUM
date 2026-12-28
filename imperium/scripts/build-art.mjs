import sharp from "sharp";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";

const OUT = "public/art";
mkdirSync(OUT, { recursive: true });

const SPRITES = {
  temple: [128, 146], office: [138, 128], inn: [146, 132], clinic: [138, 126],
  workshop: [135, 122], shop: [132, 100], house: [122, 103], hull: [164, 98],
  lamp: [25, 62], crates: [40, 39], barrels: [38, 31], statue: [33, 73],
  stall: [62, 61], tree: [62, 74], crystals: [40, 40], ore: [36, 36],
  wreck: [89, 67], generator: [55, 53], board: [47, 43], well: [41, 53],
  bed: [41, 46], shelf: [41, 53], altar: [58, 63], terminal: [45, 44],
  hound: [45, 35], marauder: [44, 40], crawler: [51, 35], drone: [30, 41],
  slug: [50, 36], automaton: [56, 51], guardian: [38, 63], wraith: [39, 54],
  gatekeeper: [61, 77]
};

const ICONS = [
  "blade", "hammer", "rifle", "staff", "pistol", "knife",
  "overalls", "coat", "robe", "jacket", "plate", "ancientArmor",
  "crestHelm", "hood", "goggles", "mask", "sunAmulet", "ring",
  "redVial", "blueVial", "bandage", "ration", "firebomb", "grenade",
  "ore", "shard", "mushroom", "scrap", "herbs", "slime",
  "cell", "box", "letter", "key", "coins", "tablet",
];

const PORTRAITS = [
  "innkeeper", "engineer", "doctor", "priest", "registrar", "inquisitor", "merchant", "smith", "smuggler",
  "guard", "elder", "boy", "pilgrim", "miner", "stone", "machine", "worker", "traveler",
];

const save = (px, w, h, file) =>
  sharp(Buffer.from(px.buffer), { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${OUT}/${file}`);

const hashColor = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return [60 + ((h >>> 0) % 150), 60 + ((h >>> 8) % 150), 60 + ((h >>> 16) % 150)];
};

const frames = {};
const AW = 512;
let cx = 0, cy = 0, row = 0;
const list = Object.entries(SPRITES).sort((a, b) => b[1][1] - a[1][1]);
for (const [name, [w, h]] of list) {
  if (cx + w + 1 > AW) { cx = 0; cy += row + 1; row = 0; }
  frames[name] = { x: cx, y: cy, w, h, lights: [{ x: w >> 1, y: h >> 1, r: 24, k: 1 }] };
  cx += w + 1;
  row = Math.max(row, h);
}
const AH = cy + row;
const atlas = new Uint8ClampedArray(AW * AH * 4);
const glowAtlas = new Uint8ClampedArray(AW * AH * 4);

for (const [name, f] of Object.entries(frames)) {
  const [r, g, b] = hashColor(name);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const o = ((f.y + y) * AW + f.x + x) * 4;
    const edge = x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1;
    atlas[o] = edge ? 15 : r; atlas[o + 1] = edge ? 12 : g; atlas[o + 2] = edge ? 20 : b; atlas[o + 3] = 255;
    if (Math.abs(x - (f.w >> 1)) < 3 && Math.abs(y - (f.h >> 1)) < 3) {
      glowAtlas[o] = 255; glowAtlas[o + 1] = 200; glowAtlas[o + 2] = 90; glowAtlas[o + 3] = 255;
    }
  }
}
await save(atlas, AW, AH, "sprites.png");
await save(glowAtlas, AW, AH, "sprites-glow.png");

{
  const S = 28, W = S * 6, buf = new Uint8ClampedArray(W * W * 4);
  for (let i = 0; i < 36; i++) {
    const [r, g, b] = hashColor(ICONS[i]);
    const ox = (i % 6) * S, oy = ((i / 6) | 0) * S;
    for (let y = 3; y < S - 3; y++) for (let x = 3; x < S - 3; x++) {
      const o = ((oy + y) * W + ox + x) * 4;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
  }
  await save(buf, W, W, "icons.png");
}

{
  const S = 96, W = S * 6, H = S * 3, buf = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < 18; i++) {
    const [r, g, b] = hashColor(PORTRAITS[i]);
    const ox = (i % 6) * S, oy = ((i / 6) | 0) * S;
    for (let y = 4; y < S - 4; y++) for (let x = 4; x < S - 4; x++) {
      const o = ((oy + y) * W + ox + x) * 4;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
  }
  await save(buf, W, H, "portraits.png");
}

{
  const S = 96, W = S * 9, buf = new Uint8ClampedArray(W * S * 4);
  const colors = [[52, 48, 42], [68, 62, 50], [45, 58, 42], [35, 42, 54], [60, 44, 38], [75, 72, 68], [88, 82, 72], [50, 54, 62], [64, 56, 48]];
  for (let i = 0; i < 9; i++) {
    const [r, g, b] = colors[i];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = ((x * 7 + y * 13) % 9) - 4;
      const o = (y * W + i * S + x) * 4;
      buf[o] = r + n; buf[o + 1] = g + n; buf[o + 2] = b + n; buf[o + 3] = 255;
    }
  }
  await save(buf, W, S, "grounds.png");

  const T = 48, WW = T * 9, wb = new Uint8ClampedArray(WW * T * 4);
  for (let i = 0; i < 9; i++) {
    const v = 45 + i * 10;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const brick = (y % 12 === 0) || ((x + ((y / 12) | 0) * 12) % 24 === 0);
      const o = (y * WW + i * T + x) * 4;
      wb[o] = brick ? 22 : v; wb[o + 1] = brick ? 20 : v - 4; wb[o + 2] = brick ? 26 : v + 4; wb[o + 3] = 255;
    }
  }
  await save(wb, WW, T, "walls.png");
}

{
  const W = 500, H = 281, buf = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    buf[o] = 16 + ((y / H) * 24) | 0; buf[o + 1] = 12 + ((y / H) * 16) | 0; buf[o + 2] = 28 + ((y / H) * 32) | 0; buf[o + 3] = 255;
  }
  await save(buf, W, H, "title.png");
}

{
  const S = 48, buf = new Uint8ClampedArray(S * S * 4);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const v = hex(c), o = (y * S + x) * 4; for (let i = 0; i < 4; i++) buf[o + i] = v[i]; };
  const C = { ink: "#07060c", hi: "#f0cf6b", brass: "#b98a36", low: "#6a4d22", deep: "#37260f", red: "#7d1a2b", redD: "#3d0c18", fill: "#13101d", fill2: "#191526" };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) set(x, y, (x + y) % 4 === 0 && (x * 3 + y) % 8 < 2 ? C.fill2 : C.fill);
  const ring = (n, a, b) => { for (let i = n; i < S - n; i++) { set(i, n, a); set(n, i, a); set(i, S - 1 - n, b); set(S - 1 - n, i, b); } };
  ring(0, C.ink, C.ink); ring(1, C.hi, C.low); ring(2, C.brass, C.brass); ring(3, C.low, C.deep); ring(4, C.ink, C.ink); ring(5, C.red, C.redD); ring(6, C.ink, C.ink);
  await save(buf, S, S, "frame.png");
}

const ts = `export type LightKind = 1 | 2 | 3 | 4;
export type Frame = { x: number; y: number; w: number; h: number; lights: { x: number; y: number; r: number; k: LightKind }[] };
export const FRAMES = ${JSON.stringify(frames)} as unknown as Record<SpriteName, Frame>;
export type SpriteName = ${Object.keys(frames).map((n) => `"${n}"`).join(" | ")};
export const ICON_NAMES = ${JSON.stringify(ICONS)} as const;
export type IconName = (typeof ICON_NAMES)[number];
export const PORTRAIT_NAMES = ${JSON.stringify(PORTRAITS)} as const;
export type PortraitName = (typeof PORTRAIT_NAMES)[number];
`;
mkdirSync("src/game/render", { recursive: true });
writeFileSync("src/game/render/atlas.ts", ts);
console.log("Generated placeholder art assets successfully");
