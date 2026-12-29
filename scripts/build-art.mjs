// Сборка графики: art-src/*.webp -> public/art/*.png + src/game/render/atlas.ts
// Запуск: node scripts/build-art.mjs
// Чтобы добавить спрайт, допишите строку в SPRITES (имя, лист, рамка, масштаб) и перезапустите скрипт.
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";

const SRC = "art-src";
const OUT = "public/art";
mkdirSync(OUT, { recursive: true });

/** имя: [лист, x0, y0, x1, y1, масштаб] */
const SPRITES = {
  temple: ["buildings-a", 72, 8, 582, 590, 0.25],
  office: ["buildings-a", 708, 78, 1260, 590, 0.25],
  inn: ["buildings-a", 36, 618, 620, 1146, 0.25],
  clinic: ["buildings-a", 706, 640, 1260, 1146, 0.25],
  workshop: ["buildings-b", 128, 6, 668, 496, 0.25],
  shop: ["buildings-b", 868, 98, 1398, 498, 0.25],
  house: ["buildings-b", 156, 543, 644, 956, 0.25],
  hull: ["buildings-b", 798, 566, 1452, 956, 0.25],
  lamp: ["props", 105, 5, 222, 304, 0.2],
  crates: ["props", 355, 60, 585, 284, 0.165],
  barrels: ["props", 672, 90, 910, 284, 0.15],
  statue: ["props", 1028, 5, 1164, 310, 0.24],
  stall: ["props", 20, 334, 294, 602, 0.22],
  tree: ["props", 338, 316, 596, 626, 0.24],
  crystals: ["props", 668, 354, 920, 604, 0.15],
  ore: ["props", 984, 362, 1224, 602, 0.14],
  wreck: ["props", 8, 658, 304, 880, 0.3],
  generator: ["props", 338, 645, 602, 898, 0.2],
  board: ["props", 654, 654, 916, 898, 0.17],
  well: ["props", 1000, 636, 1204, 904, 0.19],
  bed: ["props", 32, 940, 274, 1216, 0.16],
  shelf: ["props", 356, 926, 584, 1226, 0.17],
  altar: ["props", 646, 918, 924, 1224, 0.2],
  terminal: ["props", 958, 956, 1228, 1218, 0.16],
  hound: ["enemies", 26, 66, 364, 322, 0.128],
  marauder: ["enemies", 400, 12, 742, 326, 0.122],
  crawler: ["enemies", 842, 54, 1246, 322, 0.122],
  drone: ["enemies", 46, 342, 268, 651, 0.125],
  slug: ["enemies", 388, 370, 814, 676, 0.112],
  automaton: ["enemies", 826, 318, 1228, 684, 0.135],
  guardian: ["enemies", 18, 653, 364, 1234, 0.105],
  wraith: ["enemies", 422, 716, 774, 1214, 0.105],
  gatekeeper: ["enemies", 808, 686, 1244, 1238, 0.135],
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

const isKey = (r, g, b) => r - g > 72 && b - g > 72 && Math.abs(r - b) < 92;

const cache = new Map();
async function sheet(name) {
  if (!cache.has(name)) {
    const { data, info } = await sharp(`${SRC}/${name}.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    cache.set(name, { d: data, w: info.width, h: info.height });
  }
  return cache.get(name);
}

const glowKind = (r, g, b) => {
  if (r > 218 && g > 118 && b < 112 && r - b > 130) return 1; // янтарь
  if (g > 168 && b > 118 && g - r > 58) return 2; // бирюза
  if (g > 178 && r < 170 && b < 90) return 3; // зелень
  if (r > 214 && g < 96 && b < 84) return 4; // красный
  return 0;
};

/** Вырезает область листа, убирает пурпурный фон и уменьшает усреднением по площади. */
async function cut(name, x0, y0, x1, y1, scale, keyed = true) {
  const { d, w, h } = await sheet(name);
  x1 = Math.min(x1, w); y1 = Math.min(y1, h);
  const sw = x1 - x0, sh = y1 - y0;
  const mask = new Uint8Array(sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const i = ((y + y0) * w + x + x0) * 3;
    mask[y * sw + x] = keyed && isKey(d[i], d[i + 1], d[i + 2]) ? 0 : 1;
  }
  if (keyed) {
    // снимаем кайму на стыке с фоном
    const src = mask.slice();
    for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
      const i = y * sw + x;
      if (src[i] && (!src[i - 1] || !src[i + 1] || !src[i - sw] || !src[i + sw])) mask[i] = 0;
    }
  }
  let bx0 = sw, by0 = sh, bx1 = 0, by1 = 0;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (mask[y * sw + x]) {
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
  }
  const tw = Math.max(1, Math.round((bx1 - bx0 + 1) * scale)), th = Math.max(1, Math.round((by1 - by0 + 1) * scale));
  const px = new Uint8ClampedArray(tw * th * 4), glow = new Uint8Array(tw * th);
  const stepX = (bx1 - bx0 + 1) / tw, stepY = (by1 - by0 + 1) / th;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const ax = Math.floor(bx0 + x * stepX), bx = Math.max(ax + 1, Math.floor(bx0 + (x + 1) * stepX));
    const ay = Math.floor(by0 + y * stepY), by = Math.max(ay + 1, Math.floor(by0 + (y + 1) * stepY));
    let r = 0, g = 0, b = 0, n = 0, t = 0; const gk = [0, 0, 0, 0, 0];
    for (let yy = ay; yy < by; yy++) for (let xx = ax; xx < bx; xx++) {
      t++;
      if (!mask[yy * sw + xx]) continue;
      const i = ((yy + y0) * w + xx + x0) * 3;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      gk[glowKind(d[i], d[i + 1], d[i + 2])]++;
    }
    const o = (y * tw + x) * 4;
    if (n / t > 0.42) {
      px[o] = r / n; px[o + 1] = g / n; px[o + 2] = b / n; px[o + 3] = 255;
      const best = [1, 2, 3, 4].sort((p, q) => gk[q] - gk[p])[0];
      if (gk[best] / n > 0.4) glow[y * tw + x] = best;
    }
  }
  return { w: tw, h: th, px, glow };
}

/** Нерезкая маска: возвращает чёткость после сильного уменьшения. */
function sharpen(s, k) {
  const src = s.px.slice();
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const o = (y * s.w + x) * 4;
    if (!src[o + 3]) continue;
    for (let c = 0; c < 3; c++) {
      let sum = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= s.w || yy >= s.h) continue;
        const q = (yy * s.w + xx) * 4;
        if (!src[q + 3]) continue;
        sum += src[q + c]; n++;
      }
      if (n) s.px[o + c] = src[o + c] + (src[o + c] - sum / n) * k;
    }
  }
  return s;
}

/** Тёмный контур в один пиксель вокруг силуэта. */
function outline(s, color = [12, 9, 16]) {
  const W = s.w + 2, H = s.h + 2;
  const px = new Uint8ClampedArray(W * H * 4), glow = new Uint8Array(W * H);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const a = (y * s.w + x) * 4, b = ((y + 1) * W + x + 1) * 4;
    for (let c = 0; c < 4; c++) px[b + c] = s.px[a + c];
    glow[(y + 1) * W + x + 1] = s.glow[y * s.w + x];
  }
  const src = px.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    if (src[o + 3]) continue;
    const near = (x > 0 && src[o - 1]) || (x < W - 1 && src[o + 7]) || (y > 0 && src[o - W * 4 + 3]) || (y < H - 1 && src[o + W * 4 + 3]);
    if (near) { px[o] = color[0]; px[o + 1] = color[1]; px[o + 2] = color[2]; px[o + 3] = 255; }
  }
  return { w: W, h: H, px, glow };
}

/** Связные области свечения превращаются в источники света. */
function lightsOf(s) {
  const seen = new Uint8Array(s.w * s.h), out = [];
  for (let i = 0; i < s.glow.length; i++) {
    if (!s.glow[i] || seen[i]) continue;
    const kind = s.glow[i], stack = [i]; let n = 0, sx = 0, sy = 0; seen[i] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % s.w, y = (p / s.w) | 0; n++; sx += x; sy += y;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy, q = yy * s.w + xx;
        if (xx >= 0 && yy >= 0 && xx < s.w && yy < s.h && !seen[q] && s.glow[q] === kind) { seen[q] = 1; stack.push(q); }
      }
    }
    if (n >= 5) out.push({ x: Math.round(sx / n), y: Math.round(sy / n), r: Math.round(18 + Math.sqrt(n) * 3.4), k: kind });
  }
  return out.sort((a, b) => b.r - a.r).slice(0, 9);
}

const save = (px, w, h, file, colours, dither = 0) =>
  sharp(Buffer.from(px.buffer), { raw: { width: w, height: h, channels: 4 } }).png({ palette: true, colours, dither, quality: 100, effort: 9 }).toFile(`${OUT}/${file}`);

/* ---------- атлас спрайтов ---------- */
const frames = {}, list = [];
for (const [name, [sh, x0, y0, x1, y1, scale]] of Object.entries(SPRITES)) {
  const small = scale < 0.2;
  let s = sharpen(await cut(sh, x0, y0, x1, y1, scale), small ? 0.42 : 0.22);
  if (small || scale < 0.23) s = outline(s);
  list.push({ name, s });
}
/**
 * Варианты существ: тот же исходный рисунок, вырезанный в другом масштабе и перекрашенный.
 * Новых листов графики нет, поэтому новые существа собираются из имеющихся.
 * имя: [основа, множитель масштаба, цвет, сила перекраски]
 */
const VARIANTS = {
  bloodhound: ["hound", 1.2, [225, 60, 55], 0.78],
  palebeast: ["hound", 1.5, [240, 205, 205], 0.8],
  stoneGolem: ["gatekeeper", 0.82, [150, 165, 140], 0.85],
  lavaGolem: ["gatekeeper", 1, [255, 120, 40], 0.7],
  leech: ["slug", 1.3, [110, 80, 150], 0.8],
  shade: ["wraith", 1.1, [190, 50, 60], 0.75],
  iceCrawler: ["crawler", 1.1, [190, 220, 245], 0.8],
  deserter: ["marauder", 1, [80, 84, 100], 0.7],
};
for (const [name, [base, mult, tint, k]] of Object.entries(VARIANTS)) {
  const [sh, x0, y0, x1, y1, scale] = SPRITES[base], sc = scale * mult, small = sc < 0.2;
  let s = sharpen(await cut(sh, x0, y0, x1, y1, sc), small ? 0.42 : 0.22);
  for (let i = 0; i < s.w * s.h; i++) {
    // прозрачное и светящееся (глаза, огни) не трогаем
    if (!s.px[i * 4 + 3] || s.glow?.[i]) continue;
    const r = s.px[i * 4], g = s.px[i * 4 + 1], b = s.px[i * 4 + 2], q = Math.min(1, ((r * 0.3 + g * 0.59 + b * 0.11) / 255) * 1.9 + 0.08);
    s.px[i * 4] = Math.round(r + (tint[0] * q - r) * k); s.px[i * 4 + 1] = Math.round(g + (tint[1] * q - g) * k); s.px[i * 4 + 2] = Math.round(b + (tint[2] * q - b) * k);
  }
  if (small || sc < 0.23) s = outline(s);
  list.push({ name, s });
}
list.sort((a, b) => b.s.h - a.s.h);
const AW = 512; let cx = 0, cy = 0, row = 0;
for (const it of list) {
  if (cx + it.s.w + 1 > AW) { cx = 0; cy += row + 1; row = 0; }
  frames[it.name] = { x: cx, y: cy, w: it.s.w, h: it.s.h, lights: lightsOf(it.s) };
  cx += it.s.w + 1; row = Math.max(row, it.s.h);
}
const AH = cy + row;
const atlas = new Uint8ClampedArray(AW * AH * 4), glowAtlas = new Uint8ClampedArray(AW * AH * 4);
for (const it of list) {
  const f = frames[it.name];
  for (let y = 0; y < it.s.h; y++) for (let x = 0; x < it.s.w; x++) {
    const a = (y * it.s.w + x) * 4, b = ((y + f.y) * AW + x + f.x) * 4;
    for (let c = 0; c < 4; c++) atlas[b + c] = it.s.px[a + c];
    if (it.s.glow[y * it.s.w + x]) for (let c = 0; c < 4; c++) glowAtlas[b + c] = it.s.px[a + c];
  }
}
await save(atlas, AW, AH, "sprites.png", 128);
await save(glowAtlas, AW, AH, "sprites-glow.png", 48);

/* ---------- иконки 28x28 ---------- */
{
  const S = 28, W = S * 6, buf = new Uint8ClampedArray(W * W * 4);
  // ряды листа стоят неравномерно, поэтому границы заданы явно
  const rows = [[12, 212], [222, 422], [428, 620], [620, 828], [834, 1024], [1028, 1224]];
  for (let i = 0; i < 36; i++) {
    const gx = i % 6, gy = (i / 6) | 0;
    const probe = await cut("icons", gx * 209 + 3, rows[gy][0], gx * 209 + 207, rows[gy][1], 0.1);
    const scale = 0.1 * Math.min(26 / probe.w, 26 / probe.h);
    const s = sharpen(await cut("icons", gx * 209 + 3, rows[gy][0], gx * 209 + 207, rows[gy][1], Math.min(scale, 0.15)), 0.4);
    const ox = gx * S + ((S - s.w) >> 1), oy = gy * S + ((S - s.h) >> 1);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) for (let c = 0; c < 4; c++) buf[((oy + y) * W + ox + x) * 4 + c] = s.px[(y * s.w + x) * 4 + c];
  }
  await save(buf, W, W, "icons.png", 96);
}

/* ---------- портреты 96x96 ---------- */
{
  const S = 96, W = S * 6, H = S * 3, buf = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < 18; i++) {
    const name = i < 9 ? "portraits-a" : "portraits-b", k = i % 9, gx = k % 3, gy = (k / 3) | 0;
    const x0 = Math.round(gx * 418 + 8), y0 = Math.round(gy * 418 + 8);
    const s = sharpen(await cut(name, x0, y0, x0 + 402, y0 + 402, S / 402, false), 0.25);
    const ox = (i % 6) * S, oy = ((i / 6) | 0) * S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 4; c++) buf[((oy + y) * W + ox + x) * 4 + c] = s.px[(Math.min(y, s.h - 1) * s.w + Math.min(x, s.w - 1)) * 4 + c];
  }
  await save(buf, W, H, "portraits.png", 128);
}

/* ---------- фактуры земли 96x96 и стен 48x48 ---------- */
const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
{
  // яркость и контраст подобраны так, чтобы персонажи читались поверх земли
  const tone = [[0.86, 0.8], [0.92, 0.85], [0.86, 0.72], [0.62, 0.72], [0.8, 0.72], [0.86, 0.85], [1, 0.9], [0.9, 0.85], [0.98, 0.8]];
  const S = 96, W = S * 9, buf = new Uint8ClampedArray(W * S * 4);
  for (let i = 0; i < 9; i++) {
    const gx = i % 3, gy = (i / 3) | 0, organic = i < 5;
    const M = organic ? 14 : 0, full = S + M;
    const s = sharpen(await cut("grounds", gx * 418 + 2, gy * 418 + 2, gx * 418 + 416, gy * 418 + 416, full / 414, false), 0.3);
    const avg = [0, 0, 0]; for (let p = 0; p < s.px.length; p += 4) for (let c = 0; c < 3; c++) avg[c] += s.px[p + c] / (s.w * s.h);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      // у органических фактур края сшиваются точечным смешением, чтобы не было шва
      const sx = x < M && hash(x + i * 97, y) * M > x ? x + S : x, sy = y < M && hash(x + 31, y + i * 53) * M > y ? y + S : y;
      const a = (Math.min(sy, s.h - 1) * s.w + Math.min(sx, s.w - 1)) * 4, b = (y * W + i * S + x) * 4;
      for (let c = 0; c < 3; c++) buf[b + c] = (avg[c] + (s.px[a + c] - avg[c]) * tone[i][1]) * tone[i][0];
      buf[b + 3] = 255;
    }
  }
  await save(buf, W, S, "grounds.png", 128);

  const ys = [[2, 415], [2, 415], [2, 415], [421, 806], [421, 806], [421, 806], [812, 1252], [812, 1252], [812, 1252]];
  const T = 48, WW = T * 9, wb = new Uint8ClampedArray(WW * T * 4);
  for (let i = 0; i < 9; i++) {
    const { d, w } = await sheet("walls");
    const x0 = (i % 3) * 418 + 2, x1 = x0 + 413, [y0, y1] = ys[i];
    const s = { w: T, h: T, px: new Uint8ClampedArray(T * T * 4), glow: new Uint8Array(T * T) };
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const ax = Math.floor(x0 + ((x1 - x0) * x) / T), bx = Math.floor(x0 + ((x1 - x0) * (x + 1)) / T), ay = Math.floor(y0 + ((y1 - y0) * y) / T), by = Math.floor(y0 + ((y1 - y0) * (y + 1)) / T);
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = ay; yy < by; yy++) for (let xx = ax; xx < bx; xx++) { const q = (yy * w + xx) * 3; r += d[q]; g += d[q + 1]; b += d[q + 2]; n++; }
      const o = (y * T + x) * 4; s.px[o] = r / n; s.px[o + 1] = g / n; s.px[o + 2] = b / n; s.px[o + 3] = 255;
    }
    sharpen(s, 0.45);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) for (let c = 0; c < 4; c++) wb[(y * WW + i * T + x) * 4 + c] = s.px[(y * T + x) * 4 + c];
  }
  await save(wb, WW, T, "walls.png", 128);
}

/* ---------- титульный фон ---------- */
{
  const s = sharpen(await cut("title", 0, 0, 1672, 941, 500 / 1672, false), 0.2);
  await save(s.px, s.w, s.h, "title.png", 72, 0.5);
}

/* ---------- рамка интерфейса, 9 частей по 16 пикселей ---------- */
{
  const S = 48, buf = new Uint8ClampedArray(S * S * 4);
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const v = hex(c), o = (y * S + x) * 4; for (let i = 0; i < 4; i++) buf[o + i] = v[i]; };
  const C = { ink: "#07060c", hi: "#f0cf6b", brass: "#b98a36", low: "#6a4d22", deep: "#37260f", red: "#7d1a2b", redD: "#3d0c18", fill: "#13101d", fill2: "#191526" };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) set(x, y, (x + y) % 4 === 0 && (x * 3 + y) % 8 < 2 ? C.fill2 : C.fill);
  const ring = (n, a, b) => { for (let i = n; i < S - n; i++) { set(i, n, a); set(n, i, a); set(i, S - 1 - n, b); set(S - 1 - n, i, b); } };
  ring(0, C.ink, C.ink); ring(1, C.hi, C.low); ring(2, C.brass, C.brass); ring(3, C.low, C.deep); ring(4, C.ink, C.ink); ring(5, C.red, C.redD); ring(6, C.ink, C.ink);
  // заклёпки на планке
  for (let i = 18; i < S - 16; i += 6) for (const [x, y] of [[i, 2], [i, S - 3], [2, i], [S - 3, i]]) { set(x, y, C.hi); set(x + 1, y, C.deep); }
  // накладки по углам
  for (const [ox, oy, fx, fy] of [[0, 0, 1, 1], [S - 1, 0, -1, 1], [0, S - 1, 1, -1], [S - 1, S - 1, -1, -1]]) {
    const p = (x, y, c) => set(ox + x * fx, oy + y * fy, c);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
      if (x + y > 17) continue;
      const edge = x === 0 || y === 0 || x === 12 || y === 12 || x + y === 17;
      const inner = x === 1 || y === 1;
      p(x, y, edge ? C.ink : inner ? (fy > 0 ? C.hi : C.low) : x + y > 14 ? C.low : C.brass);
    }
    for (const [x, y, c] of [[5, 3, C.ink], [4, 4, C.ink], [5, 4, C.red], [6, 4, C.ink], [3, 5, C.ink], [4, 5, C.red], [5, 5, "#e0604a"], [6, 5, C.red], [7, 5, C.ink], [4, 6, C.ink], [5, 6, C.red], [6, 6, C.ink], [5, 7, C.ink]]) p(x, y, c);
  }
  await save(buf, S, S, "frame.png", 32);
}

const ts = `// Создано scripts/build-art.mjs. Не правьте вручную.
export type LightKind = 1 | 2 | 3 | 4;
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
console.log("atlas", AW, AH, Object.fromEntries(Object.entries(frames).map(([k, f]) => [k, `${f.w}x${f.h} L${f.lights.length}`])));
