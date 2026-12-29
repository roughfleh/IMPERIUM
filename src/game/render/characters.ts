import type { Dir, Look, WeaponLook } from "../types";

/**
 * Сборщик персонажей. Спрайт рисуется плоскими ролями (кожа, ткань, металл...),
 * затем по границам ролей сам получает свет сверху слева, тень и контур.
 */
export const CW = 24;
export const CH = 36;
/** кадры: 0 стойка, 1 шаг, 2 проход, 3 шаг другой ногой, 4 вдох */
export const FRAMES = 5;

enum R {
  None, Skin, SkinSh, Ear, Hand, Hair, Cloth, Arm, Shirt, ShirtArm, Leather, Metal, MetalArm, Brass,
  Pants, PantsB, Boot, BootB, Bone, Dark, White, Pupil, Amber, Red, Scarf, Gem, Hat, HatBrim, Bronze, BronzeArm, Teal,
}

const hexRgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a: string, b: string, k: number) => {
  const p = hexRgb(a), q = hexRgb(b);
  return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
type Ramp = [string, string, string];
const ramp = (mid: string, d = 0.46, l = 0.3): Ramp => [mix(mid, "#150f22", d), mid, mix(mid, "#ffe6b4", l)];
const flat = (c: string): Ramp => [c, c, c];
const safe = (c: string | undefined, d: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : d);

function palette(k: Look): Record<number, Ramp> {
  const skin = safe(k.skin, "#c98f66"), dye = safe(k.dye, "#7a5238"), hair = safe(k.hairColor, "#2a2230");
  const metal: Ramp = ["#3d3f50", "#747889", "#b9bcc4"], cloth = ramp(dye);
  const pants = k.outfit === "overalls" ? ramp(mix(dye, "#150f22", 0.1)) : ramp(k.outfit === "plate" ? "#4a4656" : "#4b3f45");
  const boot = k.outfit === "plate" ? metal : k.outfit === "ancient" ? ramp("#8c6a34") : ramp("#4a3328");
  const darker = (r: Ramp): Ramp => [mix(r[0], "#0c0814", 0.3), mix(r[1], "#0c0814", 0.32), mix(r[1], "#0c0814", 0.12)];
  return {
    // обсидианцы блестят: тёмная основа и холодный резкий блик
    [R.Skin]: k.painter === "obsidian" ? [mix(skin, "#000000", 0.45), skin, mix(skin, "#cfd6ff", 0.6)] : ramp(skin, 0.36),
    [R.SkinSh]: flat(mix(skin, "#1c1026", 0.46)), [R.Ear]: ramp(k.painter === "mammoth" ? mix(skin, "#1c1026", 0.16) : skin, 0.36),
    [R.Hand]: k.painter === "obsidian" ? [mix(skin, "#000000", 0.45), skin, mix(skin, "#cfd6ff", 0.6)] : ramp(k.painter === "machine" ? "#8c7a52" : k.painter === "synth" ? "#2b2b36" : skin, 0.36),
    [R.Hair]: ramp(hair, 0.42, 0.26), [R.Cloth]: cloth, [R.Arm]: cloth, [R.Shirt]: ramp("#a99a80"), [R.ShirtArm]: ramp("#a99a80"),
    [R.Leather]: ramp("#6b452b"), [R.Metal]: metal, [R.MetalArm]: metal, [R.Brass]: ["#7d5a22", "#cfa144", "#ffe08a"],
    [R.Pants]: pants, [R.PantsB]: darker(pants), [R.Boot]: boot, [R.BootB]: darker(boot), [R.Bone]: ["#8d7f66", "#d8cba6", "#fbf2cf"],
    [R.Dark]: flat("#17121f"), [R.White]: flat("#f4ead0"), [R.Pupil]: flat("#120d18"), [R.Amber]: flat("#ffb52e"), [R.Red]: flat("#c2352f"),
    [R.Scarf]: ramp(safe(k.scarf, "#84283a")), [R.Gem]: ["#1d6a68", "#3fb8a6", "#c4ffe9"], [R.Hat]: ramp(safe(k.headDye, "#5a4130")), [R.HatBrim]: ramp(mix(safe(k.headDye, "#5a4130"), "#0c0814", 0.18)),
    [R.Bronze]: ["#23504f", "#4d8b80", "#9fd3b4"], [R.BronzeArm]: ["#23504f", "#4d8b80", "#9fd3b4"], [R.Teal]: flat("#7dffe0"),
  };
}

class Grid {
  a = new Uint8Array(CW * CH);
  p(x: number, y: number, r: R) { if (x >= 0 && y >= 0 && x < CW && y < CH) this.a[y * CW + x] = r; }
  rect(x: number, y: number, w: number, h: number, r: R) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, r); }
  map(x: number, y: number, rows: string[], r: R) { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === "#") this.p(x + i, y + j, r); }); }
  /** точка и её отражение относительно оси тела */
  two(x: number, y: number, r: R) { this.p(x, y, r); this.p(23 - x, y, r); }
}

/* ---------- ноги ---------- */
function legs(g: Grid, k: Look, side: boolean, f: number) {
  if (!side) {
    const l = f === 3 ? 2 : 0, r = f === 1 ? 2 : 0, w = k.broad ? 4 : 3, x0 = k.broad ? 7 : 8;
    g.rect(x0, 25, (12 - x0) * 2, 2, R.Pants);
    g.rect(x0, 26, w, 6 - l, R.Pants); g.rect(24 - x0 - w, 26, w, 6 - r, R.PantsB);
    g.rect(x0, 31 - l, w, 3, R.Boot); g.p(x0 - 1, 33 - l, R.Boot);
    g.rect(24 - x0 - w, 31 - r, w, 3, R.BootB); g.p(24 - x0, 33 - r, R.BootB);
    return;
  }
  const q = k.broad ? 5 : 4;
  const fore = (a: R, b: R) => { g.rect(9, 26, q, 3, a); g.rect(8, 28, q, 4, a); g.rect(6, 31, 5, 3, b); };
  const aft = (a: R, b: R) => { g.rect(12, 26, q, 3, a); g.rect(13, 28, q, 3, a); g.rect(14, 30, 4, 3, b); };
  if (f === 1) { aft(R.PantsB, R.BootB); fore(R.Pants, R.Boot); }
  else if (f === 3) { fore(R.PantsB, R.BootB); aft(R.Pants, R.Boot); }
  else {
    const up = f === 2 ? 2 : 0;
    g.rect(12, 26, 4, 6 - up, R.PantsB); g.rect(11, 31 - up, 6, 3, R.BootB);
    g.rect(9, 26, 4, 6, R.Pants); g.rect(8, 31, 5, 3, R.Boot);
  }
}

/* ---------- корпус ---------- */
function torso(g: Grid, k: Look, dir: 0 | 1 | 3, f: number, oy: number) {
  const o = k.outfit, y = 17 + oy, back = dir === 3;
  const body = o === "overalls" || o === "vest" ? R.Shirt : o === "plate" ? R.Metal : o === "ancient" ? R.Bronze : R.Cloth;
  const arm = o === "overalls" || o === "vest" || o === "plate" ? R.ShirtArm : o === "ancient" ? R.BronzeArm : R.Arm;
  const sway = f === 1 ? -1 : f === 3 ? 1 : 0;

  if (dir === 1) {
    const X = k.broad ? 7 : 8, W = k.broad ? 10 : 8, B = X + W - 1;
    if (o === "plate" || o === "uniform") g.rect(B, y + 1, 2, 10, R.Cloth);
    g.rect(X, y, W, 9, body);
    if (o === "overalls") { g.rect(X, y + 3, W - 2, 6, R.Cloth); g.rect(X + 2, y, 2, 3, R.Cloth); }
    if (o === "vest") { g.rect(X + 2, y, W - 2, 9, R.Cloth); g.rect(X - 1, y + 4, 4, 7, R.Leather); }
    if (o === "jacket") { g.rect(X, y + 1, 1, 6, R.Shirt); g.rect(X, y + 7, W, 2, R.Leather); g.p(X, y + 7, R.Brass); g.rect(X, y + 9, W, 1, R.Cloth); }
    if (o === "coat") { g.rect(X, y + 7, W, 1, R.Leather); g.rect(X - 1, y + 8, W + 2, 3, R.Cloth); g.rect(X - 1 + (sway > 0 ? 0 : 1), y + 11, W + 2, 2, R.Cloth); }
    if (o === "robe") { g.rect(X, y + 7, W, 1, R.Bone); g.rect(X - 1, y + 8, W + 2, 5, R.Cloth); g.rect(X - 2 + sway, y + 12, W + 4, 34 - (y + 12), R.Cloth); for (let j = 8; j < 12; j++) g.p(X + 1, y + j, R.Bone); }
    if (o === "plate") { g.rect(X, y + 7, W, 1, R.Leather); g.rect(X, y + 8, 4, 5, R.Cloth); }
    if (o === "ancient") { g.rect(X, y + 2, 1, 5, R.Teal); g.rect(X, y + 8, W, 3, R.Bronze); }
    if (o === "uniform") { g.p(X, y + 2, R.Brass); g.p(X, y + 4, R.Brass); g.rect(X, y + 7, W, 1, R.Dark); g.rect(X, y + 8, W, 3, R.Cloth); }
    const mx = X + (W >> 1) - 1, ax = mx + (f === 1 ? 2 : f === 3 ? -2 : 0);
    g.rect(mx, y + 1, 3, 3, arm); g.rect(ax, y + 3, 3, 5, arm); g.rect(ax, y + 7, 3, 2, R.Hand);
    if (o === "robe") g.rect(ax - 1, y + 5, 5, 2, arm);
    if (k.painter === "fourarm") { const bx = mx + (f === 1 ? -1 : f === 3 ? 3 : 1) + 3; g.rect(bx, y + 4, 2, 6, R.Hand); }
    if (k.painter === "atlant") { g.p(ax + 3, y + 4, R.Gem); g.p(ax + 3, y + 5, R.Gem); }
    if (o === "plate") g.rect(mx - 1, y, 5, 3, R.MetalArm);
    if (o === "ancient") g.rect(mx - 1, y, 5, 3, R.Brass);
    if (o === "uniform") g.rect(mx - 1, y, 5, 1, R.Brass);
    if (k.scarf) { g.rect(X, y - 1, W, 2, R.Scarf); g.rect(B, y + 1, 2, 4, R.Scarf); }
    return;
  }

  const x0 = k.broad ? 7 : 8, w = (12 - x0) * 2, a = f === 1 ? 1 : f === 3 ? -1 : 0;
  g.rect(x0, y, w, 9, body);
  if (o === "overalls") { g.rect(x0 + 1, y + 3, w - 2, 6, R.Cloth); g.rect(x0 + 1, y, 1, 3, R.Cloth); g.rect(x0 + w - 2, y, 1, 3, R.Cloth); if (!back) { g.two(x0 + 2, y + 3, R.Brass); g.rect(11, y + 5, 2, 2, R.Dark); } }
  if (o === "vest") { if (back) g.rect(x0, y, w, 9, R.Cloth); else { g.rect(x0, y, 2, 9, R.Cloth); g.rect(x0 + w - 2, y, 2, 9, R.Cloth); g.rect(x0 + 1, y + 4, w - 2, 7, R.Leather); } }
  if (o === "jacket") { if (!back) { g.rect(11, y, 2, 7, R.Shirt); g.two(10, y, R.Dark); } g.rect(x0, y + 7, w, 2, R.Leather); if (!back) { g.two(11, y + 7, R.Brass); } g.rect(x0, y + 9, w, 1, R.Cloth); }
  if (o === "coat") {
    if (!back) { g.rect(11, y, 2, 4, R.Shirt); for (let i = 0; i < w; i++) g.p(x0 + i, y + 1 + Math.floor((i * 6) / w), R.Leather); }
    g.rect(x0, y + 7, w, 1, R.Leather); if (!back) g.p(12, y + 7, R.Brass);
    g.rect(x0 - 1, y + 8, w + 2, 3, R.Cloth); g.rect(x0 - 1 + (sway > 0 ? 1 : 0), y + 11, w + 1, 2, R.Cloth); g.rect(11, y + 9, 2, 4, back ? R.SkinSh : R.Dark); if (back) g.rect(11, y + 9, 1, 4, R.Dark);
  }
  if (o === "robe") {
    g.rect(x0 - 1, y + 8, w + 2, 5, R.Cloth); g.rect(x0 - 2 + (sway > 0 ? 1 : 0), y + 12, w + 3 + (sway === 0 ? 1 : 0), 34 - (y + 12), R.Cloth);
    g.rect(x0, y + 7, w, 1, R.Bone);
    if (!back) { g.p(13, y + 8, R.Bone); g.p(13, y + 9, R.Bone); g.p(13, y + 10, R.Bone); g.p(13, y + 11, R.Bone); g.rect(11, y + 2, 2, 4, R.Brass); g.two(10, y + 3, R.Brass); }
  }
  if (o === "plate") { if (back) g.rect(x0, y + 1, w, 11, R.Cloth); else { g.rect(x0, y + 7, w, 1, R.Leather); g.rect(10, y + 8, 4, 5, R.Cloth); g.rect(11, y + 1, 2, 5, R.Metal); g.p(11, y + 4, R.Brass); g.p(12, y + 4, R.Brass); } }
  if (o === "ancient") { g.rect(x0, y + 8, w, 3, R.Bronze); g.rect(11, y + 2, 2, 1, R.Teal); g.rect(11, y + 3, 1, 5, R.Teal); if (!back) { g.two(9, y + 4, R.Teal); g.two(10, y + 3, R.Teal); } }
  if (o === "uniform") { if (!back) { for (const j of [2, 4, 6]) g.two(10, y + j, R.Brass); g.rect(11, y - 1, 2, 3, R.White); } g.rect(x0, y + 7, w, 1, R.Dark); if (!back) g.two(11, y + 7, R.Brass); g.rect(x0, y + 8, w, 3, R.Cloth); }

  for (const s of [0, 1]) {
    const ax = s ? x0 + w : x0 - 3, d = s ? -a : a;
    g.rect(ax, y + 1 + Math.max(0, d), 3, 7 + Math.min(0, d), arm); g.p(s ? ax + 2 : ax, y + 1, R.None);
    g.rect(ax, y + 7 + d, 3, 2, R.Hand);
    if (o === "robe") g.rect(ax - (s ? 0 : 1), y + 5 + d, 4, 2, arm);
    if (k.painter === "fourarm") { const bx = s ? ax + 4 : ax - 3; g.rect(bx, y + 4 - d, 2, 6, R.Hand); g.p(s ? bx : bx + 1, y + 3 - d, R.Hand); }
    if (k.painter === "atlant") { g.p(s ? ax + 3 : ax - 1, y + 4 + d, R.Gem); g.p(s ? ax + 3 : ax - 1, y + 5 + d, R.Gem); }
    if (o === "plate") g.rect(ax - (s ? 0 : 1), y, 4, 3, R.MetalArm);
    if (o === "ancient") g.rect(ax - (s ? 0 : 1), y, 4, 3, R.Brass);
    if (o === "uniform") g.rect(ax, y, 3, 1, R.Brass);
  }
  if (k.scarf) { g.rect(x0, y - 1, w, 2, R.Scarf); if (!back) g.rect(x0 + 1, y + 1, 2, 4, R.Scarf); }
}

/* ---------- голова ---------- */
const HEAD_F = ["...####...", ".########.", "##########", "##########", "##########", "##########", "##########", "##########", ".########.", "..######..", "...####..."];
const HEAD_S = ["...#####..", ".########.", ".#########", "##########", "##########", "##########", "##########", ".#########", ".########.", ".######...", "...####..."];
const HAIR: Record<string, { f: string[]; s: string[]; b: string[] }> = {
  short: {
    f: ["...######...", "..########..", ".##########.", "############", "############", "###.####.###", "##........##", "#..........#"],
    s: ["...#######..", "..#########.", ".###########", ".###########", ".###########", "..#.########", ".......#####", ".......#####", "........####", ".........##."],
    b: ["...######...", "..########..", ".##########.", "############", "############", "############", "############", "############", ".##########.", ".##########.", "..########.."],
  },
  long: {
    f: ["...######...", "..########..", ".##########.", "############", "############", "####.##.####", "##........##", "##........##", "##........##", "##........##", "##........##", "##........##", "##........##", ".#........#."],
    s: ["...#######..", "..#########.", ".###########", ".###########", ".###########", "..##.#######", "......######", ".......#####", ".......#####", ".......#####", ".......#####", "......######", "......######", ".......####.", "........##.."],
    b: ["...######...", "..########..", ".##########.", "############", "############", "############", "############", "############", "############", "############", "############", "############", ".##########.", ".##########.", "..##.##.##.."],
  },
  wild: {
    f: ["#..#.##..#..", ".#########.#", "############", "############", "############", "#.##.##.####", "#..#..#..###", "#..........#", "...........#"],
    s: ["..#.#..#.#..", ".##########.", "############", ".###########", "############", ".#.#.#######", "......######", ".......#####", "......####.#", ".......##.#."],
    b: [".#..##..#.#.", "############", "############", "############", "############", "############", "############", "############", ".###########", "#.########.#", "..#.##.##..."],
  },
};
HAIR.knot = HAIR.short;

/** У кого при face = 1 рисуется борода, а у кого отметины на щеках. */
const BEARD = new Set(["human", "horned", "giant", "clay"]);
const MARKED = new Set(["mammoth", "atlant", "dusk", "fourarm", "obsidian", "synth"]);

function head(g: Grid, k: Look, dir: 0 | 1 | 3, oy: number) {
  const y = 6 + oy, side = dir === 1, back = dir === 3, P = k.painter;
  g.rect(10, y + 10, 4, 2, R.SkinSh);
  g.map(7, y, side ? HEAD_S : HEAD_F, R.Skin);
  if (P === "stone") { g.rect(7, y + 1, 10, 8, R.Skin); if (!side) g.rect(8, y + 9, 8, 1, R.Skin); }
  if (P === "giant") g.rect(6, y + 2, 12, 7, R.Skin);
  if (P === "synth") g.rect(10, y + 10, 4, 2, R.Dark);
  if (P === "mammoth") {
    if (side) { g.rect(11, y + 1, 6, 8, R.Ear); g.p(16, y + 1, R.None); g.p(16, y + 8, R.None); }
    else { g.rect(3, y + 1, 4, 7, R.Ear); g.rect(17, y + 1, 4, 7, R.Ear); g.two(3, y + 1, R.None); g.two(3, y + 7, R.None); }
  }

  if (!back) {
    if (side) {
      if (P !== "machine" && P !== "synth") g.p(6, y + 6, R.Skin);
      if (P === "grey") { g.rect(7, y + 5, 3, 2, R.Pupil); g.p(8, y + 5, R.White); }
      else if (P === "stone") { g.rect(7, y + 4, 4, 1, R.SkinSh); g.rect(8, y + 5, 2, 1, R.Amber); g.p(12, y + 7, R.SkinSh); g.p(13, y + 6, R.SkinSh); g.p(13, y + 5, R.SkinSh); g.p(11, y + 8, R.SkinSh); }
      else if (P === "machine") { g.rect(7, y + 4, 3, 3, R.Dark); g.rect(7, y + 4, 2, 3, R.Teal); g.rect(12, y + 4, 3, 3, R.Brass); g.p(8, y + 8, R.Dark); g.p(10, y + 8, R.Dark); }
      else if (P === "mammoth") { g.p(8, y + 4, R.Pupil); g.rect(5, y + 5, 3, 3, R.Skin); g.rect(4, y + 7, 2, 8, R.Skin); g.p(6, y + 14, R.Skin); g.rect(4, y + 10, 2, 1, R.SkinSh); g.rect(4, y + 13, 2, 1, R.SkinSh); for (const [x, j] of [[7, 8], [6, 9], [6, 10], [6, 11]]) g.p(x, y + j, R.Bone); }
      else if (P === "giant") { g.rect(7, y + 3, 4, 1, R.SkinSh); g.p(8, y + 5, R.Pupil); g.rect(5, y + 5, 2, 3, R.Skin); g.p(6, y + 8, R.SkinSh); g.p(8, y + 9, R.SkinSh); g.p(9, y + 9, R.SkinSh); g.p(13, y + 5, R.SkinSh); g.p(13, y + 6, R.SkinSh); }
      else if (P === "obsidian") { g.rect(8, y + 5, 2, 1, R.Amber); }
      else if (P === "fourarm") { g.rect(8, y + 4, 2, 1, R.SkinSh); g.rect(8, y + 5, 2, 1, R.White); g.p(8, y + 8, R.SkinSh); }
      else if (P === "synth") { g.rect(7, y + 4, 5, 3, R.Dark); g.p(8, y + 5, R.Amber); g.p(13, y + 7, R.Amber); g.p(13, y + 8, R.Amber); }
      else { g.rect(8, y + 4, 2, 1, R.SkinSh); g.rect(8, y + 5, 1, 2, R.Pupil); g.p(9, y + 5, R.White); g.p(9, y + 6, R.White); g.p(8, y + 8, R.SkinSh); g.p(13, y + 5, R.SkinSh); g.p(13, y + 6, R.SkinSh); if (P === "clay") { g.p(8, y + 5, R.Bone); g.p(8, y + 6, R.Bone); for (const [x, j] of [[11, 2], [12, 3], [12, 4], [10, 8], [11, 9]]) g.p(x, y + j, R.SkinSh); } }
      if (k.face === 1 && MARKED.has(P)) { g.p(11, y + 6, R.SkinSh); g.p(11, y + 7, R.SkinSh); g.p(12, y + 6, R.SkinSh); }
      if (k.face === 1 && BEARD.has(P)) g.map(7, y + 7, [".####.....", "######....", ".#####....", "..###....."], R.Hair);
      if (k.face === 2) { g.p(10, y + 4, R.Red); g.p(10, y + 5, R.Red); g.p(11, y + 6, R.Red); g.p(11, y + 7, R.Red); }
      if (k.face === 3) { g.rect(8, y + 7, 4, 1, R.Red); g.p(9, y + 3, R.Red); }
    } else {
      if (P === "grey") { g.rect(8, y + 5, 3, 2, R.Pupil); g.rect(13, y + 5, 3, 2, R.Pupil); g.p(9, y + 5, R.White); g.p(14, y + 5, R.White); g.rect(11, y + 8, 2, 1, R.SkinSh); if (k.face === 1) { g.two(8, y + 8, R.SkinSh); g.two(9, y + 3, R.SkinSh); } }
      else if (P === "stone") { g.rect(8, y + 4, 8, 1, R.SkinSh); g.two(9, y + 5, R.Amber); g.two(10, y + 5, R.Amber); g.p(13, y + 1, R.SkinSh); g.p(14, y + 2, R.SkinSh); g.p(14, y + 3, R.SkinSh); g.p(8, y + 7, R.SkinSh); g.p(9, y + 8, R.SkinSh); g.rect(10, y + 8, 4, 1, R.SkinSh); if (k.face === 1) { g.p(16, y + 6, R.None); g.p(16, y + 7, R.None); g.p(15, y + 7, R.Dark); } }
      else if (P === "machine") { g.rect(9, y + 4, 6, 4, R.Dark); g.rect(11, y + 4, 3, 3, R.Teal); g.p(11, y + 4, R.White); g.two(6, y + 5, R.Brass); g.two(6, y + 4, R.Brass); g.two(6, y + 6, R.Brass); g.two(5, y + 5, R.Brass); for (const x of [9, 11, 13]) g.p(x, y + 9, R.Dark); if (k.face === 1) g.rect(8, y + 8, 8, 1, R.Dark); }
      else if (P === "mammoth") { g.two(9, y + 4, R.Pupil); g.rect(11, y + 5, 2, 11, R.Skin); for (const j of [6, 7, 8, 9]) g.two(10, y + j, R.SkinSh); g.rect(11, y + 10, 2, 1, R.SkinSh); g.rect(11, y + 13, 2, 1, R.SkinSh); for (const [x, j] of [[9, 9], [8, 10], [8, 11], [7, 12]]) g.two(x, y + j, R.Bone); }
      else if (P === "giant") { g.rect(8, y + 3, 8, 1, R.SkinSh); g.two(9, y + 5, R.Pupil); g.two(10, y + 6, R.SkinSh); g.two(10, y + 7, R.SkinSh); g.rect(11, y + 8, 2, 1, R.SkinSh); g.rect(10, y + 9, 4, 1, R.SkinSh); }
      else if (P === "obsidian") { g.two(9, y + 5, R.Amber); g.two(10, y + 5, R.Amber); }
      else if (P === "fourarm") { g.two(9, y + 4, R.SkinSh); g.two(10, y + 4, R.SkinSh); g.two(9, y + 5, R.White); g.two(10, y + 5, R.White); g.rect(11, y + 8, 2, 1, R.SkinSh); }
      else if (P === "synth") { g.rect(8, y + 4, 8, 3, R.Dark); g.two(10, y + 5, R.Amber); g.two(7, y + 8, R.Amber); }
      else { g.two(9, y + 4, R.SkinSh); g.two(10, y + 4, R.SkinSh); g.two(9, y + 5, R.White); g.two(9, y + 6, R.White); g.two(10, y + 5, R.Pupil); g.two(10, y + 6, R.Pupil); g.rect(11, y + 8, 2, 1, R.SkinSh); if (P === "clay") { g.two(10, y + 5, R.Bone); g.two(10, y + 6, R.Bone); for (const [x, j] of [[13, 1], [14, 2], [14, 3], [8, 7], [8, 8], [9, 9]]) g.p(x, y + j, R.SkinSh); } }
      if (k.face === 1 && MARKED.has(P)) { g.two(8, y + 6, R.SkinSh); g.two(8, y + 7, R.SkinSh); }
      if (k.face === 1 && BEARD.has(P)) g.map(7, y + 7, ["##......##", "###.##.###", ".########.", "..######.."], R.Hair);
      if (k.face === 2) { g.p(14, y + 3, R.Red); g.p(14, y + 4, R.Red); g.p(15, y + 5, R.Red); g.p(15, y + 6, R.Red); g.p(14, y + 7, R.Red); }
      if (k.face === 3) { g.two(8, y + 7, R.Red); g.two(9, y + 7, R.Red); g.rect(11, y + 2, 2, 2, R.Red); }
    }
  }
  if ((P === "human" || P === "clay" || P === "giant") && !side) g.two(P === "giant" ? 5 : 6, y + 6, R.Ear);
  if (P === "atlant") {
    if (side) for (const [x, j] of [[13, 4], [14, 3], [14, 5], [15, 2], [15, 4], [15, 6]]) g.p(x, y + j, R.Gem);
    else { for (const [x, j] of [[6, 4], [5, 3], [5, 5], [4, 2], [4, 4], [4, 6]]) g.two(x, y + j, R.Gem); if (!back) { g.two(8, y + 8, R.SkinSh); g.p(9, y + 1, R.SkinSh); g.p(13, y + 2, R.SkinSh); } }
  }

  const covered = k.headgear === "hood" || k.headgear === "crestHelm";
  if (!covered) {
    const h = HAIR[k.hair];
    if (h) g.map(6, y - 2, side ? h.s : back ? h.b : h.f, R.Hair);
    if (k.hair === "knot") { if (side) { g.map(15, y - 1, [".###", "####", "####", ".##."], R.Ear); g.map(15, y - 1, [".###", "####", "####", ".##."], R.Hair); g.rect(14, y, 1, 3, R.Brass); } else { g.rect(10, y - 6, 4, 3, R.Hair); g.p(10, y - 6, R.None); g.p(13, y - 6, R.None); g.rect(10, y - 3, 4, 1, R.Brass); } }
    if (k.hair === "mohawk") { if (side) g.map(7, y - 5, ["..#.#.#.#..", ".##########", "###########", ".##########", "......#####", ".......####"], R.Hair); else g.map(10, y - 5, [".##.", "####", "####", "####", "####", "####", ".##.", ...(back ? ["####", "####", "####", ".##."] : [])], R.Hair); }
    if (k.hair === "ridge") { if (side) g.map(8, y - 2, ["..##.##..", ".########", "#########"], R.Ear); else g.map(8, y - 2, ["##.##.##", "########"], R.Ear); }
    if (k.hair === "crystal") { if (side) g.map(9, y - 4, ["...#....", "...##.#.", ".#.##.##", ".#######"], R.Gem); else g.map(8, y - 4, ["...##...", ".#.##...", ".#.##.#.", "########"], R.Gem); }
    if (k.hair === "antenna") { const x = side ? 13 : 15; g.rect(x, y - 4, 1, 5, R.Metal); g.p(x, y - 5, R.Red); }
    if (k.hair === "fin") { if (side) g.map(8, y - 3, ["...####..", ".########", "#########"], R.Brass); else g.rect(11, y - 3, 2, 5, R.Brass); }
  }
  if ((P === "grey" || P === "dusk") && !covered) {
    const n = P === "dusk" ? 2 : 0; // у сумеречников уши короче
    if (side) for (const [x, j] of [[13, 5], [14, 5], [14, 4], [15, 4], [16, 3], [17, 3], [18, 2]].slice(0, 7 - n)) g.p(x, y + j, R.Ear);
    else for (const [x, j] of [[6, 5], [6, 4], [5, 4], [5, 3], [4, 3], [4, 2], [3, 2], [3, 1]].slice(0, 8 - n)) g.two(x, y + j, R.Ear);
  }
  if (P === "horned") {
    if (side) for (const [x, j] of [[11, 0], [12, 0], [12, -1], [13, -1], [14, -2], [14, -3], [13, -4]]) g.p(x, y + j, R.Bone);
    else for (const [x, j] of [[8, 0], [7, 0], [7, -1], [6, -1], [6, -2], [5, -3], [6, -3], [6, -4]]) g.two(x, y + j, R.Bone);
  }
  gear(g, k, dir, y);
}

function gear(g: Grid, k: Look, dir: 0 | 1 | 3, y: number) {
  const side = dir === 1, back = dir === 3;
  switch (k.headgear) {
    case "hood":
      // накидка соединяет капюшон с плечами
      if (side) { g.rect(7, y + 9, 11, 4, R.HatBrim); g.rect(8, y + 13, 9, 1, R.HatBrim); } else { g.rect(6, y + 10, 12, 3, R.HatBrim); g.rect(8, y + 13, 8, 1, R.HatBrim); }
      if (back) g.map(5, y - 2, ["....######....", "..##########..", ".############.", ".############.", "##############", "##############", "##############", "##############", ".############.", ".############.", "..##########..", "..##########..", "...########..."], R.Hat);
      else if (side) { g.map(6, y - 2, ["...######...", ".##########.", "############", "#############", "###.########", "##....#######", "#.....#######", "#.....#######", "#....########", "##...########", ".###########.", "..##########.", "...########.."], R.Hat); }
      else g.map(5, y - 2, ["....######....", "..##########..", ".############.", ".############.", "#####....#####", "###........###", "##..........##", "##..........##", "##..........##", "###........###", ".####....####.", ".############.", "..##########.."], R.Hat);
      break;
    case "crestHelm":
      if (side) { g.map(7, y - 1, ["..######..", ".#########", "##########", "##########", "##########", "##########", "##########", "##########", "##########", ".#########", ".########."], R.Metal); g.rect(7, y + 4, 5, 2, R.Dark); g.rect(7, y + 5, 3, 1, R.Amber); g.rect(8, y + 7, 1, 3, R.Dark); g.map(8, y - 5, ["...#######..", "..##########", ".###########", ".....#######", "........####", ".........###", ".........###", "..........##"], R.Scarf); }
      else { g.map(7, y - 1, ["...####...", ".########.", "##########", "##########", "##########", "##########", "##########", "##########", "##########", "##########", ".########."], R.Metal); if (!back) { g.rect(8, y + 4, 8, 2, R.Dark); g.two(9, y + 5, R.Amber); g.two(10, y + 5, R.Amber); g.rect(11, y + 3, 2, 7, R.Brass); g.two(9, y + 8, R.Dark); } g.rect(11, y - 5, 2, back ? 12 : 6, R.Scarf); g.rect(10, y - 4, 4, 3, R.Scarf); }
      break;
    case "goggles":
      if (side) { g.rect(7, y + 2, 11, 1, R.Leather); g.rect(7, y + 1, 3, 3, R.Brass); g.rect(7, y + 2, 2, 1, R.Gem); }
      else { g.rect(6, y + 2, 12, 1, R.Leather); if (!back) { g.rect(8, y + 1, 3, 3, R.Brass); g.rect(13, y + 1, 3, 3, R.Brass); g.p(9, y + 2, R.Gem); g.p(14, y + 2, R.Gem); g.p(10, y + 2, R.Teal); } }
      break;
    case "mask":
      if (side) { g.rect(6, y + 6, 5, 4, R.Metal); g.rect(5, y + 7, 2, 2, R.Brass); g.rect(11, y + 6, 6, 1, R.Leather); }
      else if (back) g.rect(6, y + 6, 12, 1, R.Leather);
      else { g.rect(8, y + 7, 8, 4, R.Metal); g.two(8, y + 8, R.Brass); g.two(9, y + 8, R.Brass); g.rect(11, y + 8, 2, 2, R.Dark); g.two(7, y + 6, R.Leather); }
      break;
    case "wideHat":
      g.rect(3, y + 1, 18, 2, R.HatBrim); g.rect(5, y + 3, 14, 1, R.HatBrim); g.map(7, y - 4, ["..######..", ".########.", "##########", "##########", "##########"], R.Hat); g.rect(7, y, 10, 1, R.Scarf);
      break;
    case "cap":
      g.map(6, y - 2, ["...######...", ".##########.", "############", "############"], R.Hat); if (side) g.rect(3, y + 2, 8, 1, R.HatBrim); else if (!back) g.rect(6, y + 2, 12, 1, R.HatBrim); if (!back && !side) g.rect(11, y, 2, 1, R.Brass);
      break;
    case "minerHelm":
      g.map(6, y - 2, ["...######...", ".##########.", "############", "############"], R.Brass); g.rect(5, y + 2, 14, 1, R.Brass);
      if (side) { g.rect(6, y - 1, 2, 3, R.Metal); g.p(5, y, R.Amber); g.p(6, y, R.Amber); } else if (!back) { g.rect(10, y - 1, 4, 3, R.Metal); g.rect(11, y, 2, 1, R.Amber); }
      break;
    default:
  }
}

/* ---------- раскраска ---------- */
const OUTLINE = "#0e0a15";
const FLAT = new Set<number>([R.SkinSh, R.Dark, R.White, R.Pupil, R.Amber, R.Red, R.Teal]);

function render(ctx: CanvasRenderingContext2D, ox: number, oy: number, g: Grid, pal: Record<number, Ramp>, flip: boolean) {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= CW || y >= CH ? 0 : g.a[y * CW + x]);
  for (let y = 0; y < CH; y++) {
    let run = 0, len = 0;
    for (let x = 0; x < CW; x++) {
      const r = at(x, y);
      if (x === 0 || at(x - 1, y) !== r) { run = 0; len = 1; while (at(x + len, y) === r && x + len < CW) len++; } else run++;
      let c = "";
      if (!r) { if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) c = OUTLINE; else continue; }
      else {
        let s = 0;
        if (!FLAT.has(r)) {
          if (at(x, y - 1) !== r) s++; if (at(x - 1, y) !== r) s++;
          if (at(x, y + 1) !== r) s--; if (at(x + 1, y) !== r) s--;
          if (s === 0 && len >= 6 && run >= len * 0.7) s = -1;
        }
        c = pal[r]?.[s > 0 ? 2 : s < 0 ? 0 : 1] ?? "#ff00ff";
      }
      ctx.fillStyle = c;
      ctx.fillRect(ox + (flip ? CW - 1 - x : x), oy + y, 1, 1);
    }
  }
}

const sheets = new Map<string, HTMLCanvasElement>();
/** Лист 5 кадров на 4 направления. Кешируется по внешности. */
export function sheet(look: Look): HTMLCanvasElement {
  const key = JSON.stringify(look);
  let c = sheets.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = CW * FRAMES; c.height = CH * 4;
  if (look.painter === "giant" || look.painter === "mammoth") look = { ...look, broad: true };
  const ctx = c.getContext("2d")!, pal = palette(look), low = look.small ? 3 : 0;
  for (const dir of [0, 1, 2, 3] as Dir[]) for (let f = 0; f < FRAMES; f++) {
    const g = new Grid(), view = (dir === 2 ? 1 : dir) as 0 | 1 | 3, bob = f === 1 || f === 3 || f === 4 ? 1 : 0;
    legs(g, look, view === 1, f); torso(g, look, view, f, bob + low); head(g, look, view, bob + low);
    render(ctx, f * CW, dir * CH, g, pal, dir === 2);
  }
  if (sheets.size > 90) sheets.clear();
  sheets.set(key, c);
  return c;
}

/** x — середина ступней, y — земля. */
export function drawChar(ctx: CanvasRenderingContext2D, look: Look, dir: Dir, frame: number, x: number, y: number) {
  ctx.drawImage(sheet(look), frame * CW, dir * CH, CW, CH, Math.round(x) - 12, Math.round(y) - 34, CW, CH);
}

/** Оружие рисуется попиксельной линией под любым углом, без поворота растра. */
export function drawWeapon(ctx: CanvasRenderingContext2D, kind: WeaponLook, hx: number, hy: number, ang: number) {
  if (kind === "none") return;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const dot = (i: number, j: number, c: string, s = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(hx + cos * i - sin * j), Math.round(hy + sin * i + cos * j), s, s); };
  const bar = (a: number, b: number, j: number, c: string) => { for (let i = a; i <= b; i += 0.7) dot(i, j, c); };
  const edge = (a: number, b: number, w: number) => { for (let j = -w; j <= w; j++) bar(a, b, j, "#0e0a15"); };
  if (kind === "blade" || kind === "knife") { const n = kind === "blade" ? 14 : 8; edge(-3, n + 1, 2); bar(-3, 0, 0, "#6b452b"); bar(2, n, 0, "#d3d4da"); bar(2, n - 1, 1, "#7a7d8c"); for (let j = -2; j <= 2; j++) dot(1, j, "#cfa144"); }
  else if (kind === "hammer") { edge(-5, 10, 1); bar(-5, 10, 0, "#8a5a36"); for (let j = -5; j <= 5; j++) bar(9, 14, j, Math.abs(j) === 5 ? "#0e0a15" : j < 0 ? "#a4a7b2" : "#5d6070"); }
  else if (kind === "staff") { edge(-9, 11, 1); bar(-9, 11, 0, "#d8cba6"); for (let j = -2; j <= 2; j++) bar(11, 15, j, "#fbf2cf"); dot(13, -1, "#120d18"); dot(13, 1, "#120d18"); bar(9, 11, 2, "#c2352f"); }
  else if (kind === "rifle") { edge(-7, 14, 1); bar(-7, -2, 0, "#6b452b"); bar(-7, -3, 1, "#6b452b"); bar(-1, 14, 0, "#9a9daa"); bar(2, 7, 1, "#6b452b"); }
  else if (kind === "pistol") { edge(-1, 8, 1); bar(0, 7, 0, "#cfa144"); bar(3, 7, -1, "#7dffe0"); bar(-1, 1, 2, "#6b452b"); }
}
