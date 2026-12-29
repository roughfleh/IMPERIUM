import { BH, BW, dist, idx, type Battle, type Unit } from "../battle/battle";
import { ABILITY } from "../data/classes";
import { ITEM } from "../data/items";
import { drawSpr, silhouette, spr } from "./assets";
import { drawChar, drawWeapon } from "./characters";
import { applyLight, text, type Light, type Weather } from "./effects";
import { noise, paintGround } from "./ground";
import { GROUND } from "../world/maps";

export const C = 32;
const GW = 40, GH = 26, OX = 10, OY = 7;
const THEME = {
  town: { ground: GROUND.cobble, wall: 3, rough: false, cover: ["crates", "barrels", "crates"], side: ["lamp", "crates"], light: [0.8, 0.74, 0.76], glow: "#ffb14a" },
  waste: { ground: GROUND.cracked, wall: 0, rough: true, cover: ["crates", "barrels", "ore"], side: ["tree", "tree"], light: [0.86, 0.76, 0.72], glow: "#ffb14a" },
  mine: { ground: GROUND.mine, wall: 1, rough: true, cover: ["crates", "ore", "barrels"], side: ["lamp", "barrels"], light: [0.55, 0.52, 0.64], glow: "#ffb14a" },
  ruins: { ground: GROUND.slab, wall: 2, rough: false, cover: ["crystals", "pillar", "pillar"], side: ["statue", "statue"], light: [0.6, 0.7, 0.74], glow: "#4fe0c4" },
} as const;

export class BattleView {
  private ground: HTMLCanvasElement;
  ox = 0;
  oy = 0;
  constructor(private b: Battle) {
    const t = THEME[b.setup.theme], ground = new Uint8Array(GW * GH).fill(t.ground), wall = new Uint8Array(GW * GH);
    if (b.setup.theme === "waste") for (let i = 0; i < ground.length; i++) if (noise((i % GW) / 5, Math.floor(i / GW) / 5, 31 + b.setup.foes.length) > 0.6) ground[i] = GROUND.ash;
    for (let y = 0; y < OY; y++) for (let x = 0; x < GW; x++) wall[y * GW + x] = 1;
    this.ground = paintGround({ w: GW, h: GH, ground, wall, wallTex: t.wall, rough: t.rough, outdoor: b.setup.theme === "waste" });
  }
  /** Размещает поле между верхней и нижней панелями. */
  layout(w: number, h: number, top: number, bottom: number) {
    this.ox = Math.round((w - BW * C) / 2);
    this.oy = Math.round(top + Math.max(26, (h - top - bottom - BH * C) / 2 + 10));
  }
  cellAt(px: number, py: number) { return { x: Math.floor((px - this.ox) / C), y: Math.floor((py - this.oy) / C) }; }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, weather: Weather, k: number) {
    const b = this.b, t = THEME[b.setup.theme], { ox, oy } = this, now = b.time;
    ctx.fillStyle = "#07060c"; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(this.ground, ox - OX * 16, oy - OY * 16);
    const cell = (i: number, inset = 0) => [ox + (i % BW) * C + inset, oy + Math.floor(i / BW) * C + inset, C - inset * 2] as const;
    // разметка поля
    ctx.fillStyle = "rgba(10,7,16,0.42)";
    for (let x = 0; x <= BW; x++) for (let y = 0; y < BH * C; y += 4) ctx.fillRect(ox + x * C, oy + y, 1, 2);
    for (let y = 0; y <= BH; y++) for (let x = 0; x < BW * C; x += 4) ctx.fillRect(ox + x, oy + y * C, 2, 1);

    for (const [i, f] of b.fields) {
      const [x, y] = cell(i); ctx.fillStyle = f.kind === "fire" ? "rgba(120,34,10,0.5)" : "rgba(70,110,20,0.5)"; ctx.fillRect(x + 2, y + 2, C - 4, C - 4);
      for (let q = 0; q < 9; q++) { const px = x + 4 + ((q * 37) % 24), ph = (now / 90 + q * 1.7) % 6; if (f.kind === "fire") { ctx.fillStyle = ph < 2 ? "#ffe08a" : ph < 4 ? "#ff9a3a" : "#c2352f"; ctx.fillRect(px, y + C - 5 - ((q * 13) % 18) - ph * 1.6, 2, 5 - ph * 0.6); } else { ctx.fillStyle = q % 2 ? "#a8e05a" : "#6d9438"; ctx.fillRect(px, y + 6 + ((q * 17) % 20), ph < 3 ? 3 : 2, 2); } }
    }
    const mine = b.phase === "hero", a = ABILITY[b.ability], cur = idx(b.cursor.x, b.cursor.y);
    if (mine) {
      const range = b.item ? 4 : a.target === "around" ? 1 : b.rangeOf(a), aim = b.item !== null || a.target === "cell";
      if (!aim) for (const [i, c] of b.flood(b.hero.x, b.hero.y, b.hero.ap)) { if (!c) continue; const [x, y] = cell(i, 2); ctx.fillStyle = "rgba(240,207,107,0.13)"; ctx.fillRect(x, y, C - 4, C - 4); ctx.fillStyle = "rgba(240,207,107,0.6)"; ctx.fillRect(x + 13, y + 13, 2, 2); }
      ctx.fillStyle = aim ? "rgba(255,154,58,0.75)" : "rgba(224,96,74,0.6)";
      for (let i = 0; i < BW * BH; i++) { const d = dist({ x: i % BW, y: Math.floor(i / BW) }, b.hero); if (!d || d > range) continue; const [x, y, s] = cell(i, 1); ctx.fillRect(x, y, 4, 1); ctx.fillRect(x, y, 1, 4); ctx.fillRect(x + s - 4, y + s - 1, 4, 1); ctx.fillRect(x + s - 1, y + s - 4, 1, 4); }
      if (!aim && !b.at(b.cursor.x, b.cursor.y)) { ctx.fillStyle = "#f0cf6b"; for (const [x, y] of b.route(b.hero, b.cursor.x, b.cursor.y, b.hero.ap)) ctx.fillRect(ox + x * C + 14, oy + y * C + 14, 4, 4); }
      if (aim && dist(b.cursor, b.hero) <= range && !a.dash) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = b.cursor.x + i, y = b.cursor.y + j; if (x < 0 || y < 0 || x >= BW || y >= BH) continue; ctx.fillStyle = "rgba(255,120,40,0.28)"; ctx.fillRect(ox + x * C + 1, oy + y * C + 1, C - 2, C - 2); }
    }
    // клетки, по которым ударят в следующий ход
    for (const th of b.threats) for (const i of th.cells) { const [x, y] = cell(i, 1); ctx.fillStyle = Math.sin(now / 130) > 0 ? "rgba(194,53,47,0.5)" : "rgba(194,53,47,0.32)"; ctx.fillRect(x, y, C - 2, C - 2); ctx.fillStyle = "#ff6a52"; for (let q = 0; q < C - 2; q += 6) ctx.fillRect(x + ((q + Math.floor(now / 60)) % (C - 2)), y + C - 4 - q, 2, 2); }

    const items: { y: number; draw: () => void }[] = [];
    for (const c of b.covers) items.push({ y: c.y * C + 27, draw: () => { ctx.fillStyle = "rgba(8,6,14,0.45)"; ctx.fillRect(ox + c.x * C + 2, oy + c.y * C + 23, 28, 5); drawSpr(ctx, t.cover[c.s], ox + c.x * C + 16, oy + c.y * C + 29); } });
    [-1.2, BW + 0.2].forEach((x, i) => { for (const y of [0.9, 4.8]) items.push({ y: y * C, draw: () => drawSpr(ctx, t.side[(i + Math.round(y)) % 2], ox + x * C + 16, oy + y * C) }); });
    for (const u of b.units) if (u.alpha > 0.02) items.push({ y: u.y * C + 28 + u.oy, draw: () => this.unit(ctx, u, now) });
    items.sort((p, q) => p.y - q.y).forEach((i) => i.draw());

    for (const s of b.shots) {
      const px = (v: number, o: number) => o + v * C + 16, x = px(s.x0 + (s.x1 - s.x0) * s.k, ox), y = px(s.y0 + (s.y1 - s.y0) * s.k, oy) - 8 - (s.arc ? Math.sin(s.k * Math.PI) * 34 : 0);
      ctx.fillStyle = s.color; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 5, 3);
      ctx.globalAlpha = 0.5; const dx = Math.sign(s.x1 - s.x0), dy = Math.sign(s.y1 - s.y0); for (let q = 1; q < 5; q++) ctx.fillRect(Math.round(x - dx * q * 4) - 1, Math.round(y - dy * q * 4), 2, 1); ctx.globalAlpha = 1;
    }
    for (const e of b.booms) { const q = e.t / 420, r = (6 + q * 24) * e.r; ctx.fillStyle = e.color; ctx.globalAlpha = 1 - q; for (let i = 0; i < 18; i++) { const an = (i / 18) * 6.28 + e.x; ctx.fillRect(Math.round(ox + e.x * C + 16 + Math.cos(an) * r), Math.round(oy + e.y * C + 14 + Math.sin(an) * r * 0.8), 3, 3); } ctx.globalAlpha = 1; }

    const li: Light[] = [{ x: ox + b.hero.x * C + 16 + b.hero.ox, y: oy + b.hero.y * C + 8 + b.hero.oy, r: 90, color: "#ffd9a0", a: 0.4 }];
    for (const [i, f] of b.fields) li.push({ x: ox + (i % BW) * C + 16, y: oy + Math.floor(i / BW) * C + 16, r: 52, color: f.kind === "fire" ? "#ff8a3a" : "#8fd050", a: 0.75 + Math.sin(now / 90 + i) * 0.15 });
    for (const x of [-0.7, BW - 0.3]) li.push({ x: ox + x * C + 16, y: oy - 20, r: 110, color: t.glow, a: 0.6 });
    applyLight(ctx, w, h, t.light, li);
    weather.draw(ctx, w, h, 0, 0);
    // затемнение за пределами поля
    ctx.fillStyle = "rgba(7,6,12,0.5)"; for (let i = 0; i < 3; i++) { const m = 10 + i * 18; ctx.fillRect(0, 0, ox - m, h); ctx.fillRect(ox + BW * C + m, 0, w, h); ctx.fillRect(ox - m, oy + BH * C + m, BW * C + m * 2, h); }

    if (mine) { const [x, y, s] = cell(cur, 0), q = Math.sin(now / 160) > 0 ? 0 : 1; ctx.fillStyle = "#ffe9a6"; for (const [i, j, p, r] of [[q, q, 7, 2], [q, q, 2, 7], [s - 7 - q, q, 7, 2], [s - 2 - q, q, 2, 7], [q, s - 2 - q, 7, 2], [q, s - 7 - q, 2, 7], [s - 7 - q, s - 2 - q, 7, 2], [s - 2 - q, s - 7 - q, 2, 7]]) ctx.fillRect(x + i, y + j, p, r); }
    for (const u of b.units) if (!u.dead && !u.hero) this.bars(ctx, u, k);
    const target = b.at(b.cursor.x, b.cursor.y);
    if (mine && target && !target.hero && !b.item && a.target === "foe") {
      const ok = dist(b.hero, target) <= b.rangeOf(a), x = ox + target.x * C + 16, y = oy + target.y * C - (target.foe?.boss ? 36 : 14);
      const way = ok ? null : b.approach(a, target), from = way?.length ? { ...b.hero, x: way[way.length - 1][0], y: way[way.length - 1][1] } : b.hero;
      if (way) { ctx.fillStyle = "#f0cf6b"; for (const [i, j] of way) ctx.fillRect(ox + i * C + 14, oy + j * C + 14, 4, 4); }
      text(ctx, ok || way?.length ? `${b.chance(from, target, a.accuracy ?? 0)}%${a.power ? "  " + b.estimate(a, target) : ""}` : "далеко", x, y, ok || way?.length ? "#ffe9a6" : "#a3a2ab", 8 * k);
      if (ok && dist(b.hero, target) > 1 && b.covered(b.hero, target)) text(ctx, "укрытие", x, y - 9 * k, "#9fc8ff", 8 * k);
    }
    if (mine && b.item) text(ctx, ITEM[b.item].name, ox + (BW * C) / 2, oy - 6, "#ff9a3a", 8 * k);
    for (const f of b.floats) { const q = f.t / 1100; ctx.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; text(ctx, f.text, ox + f.x * C + 16, oy + f.y * C + 2 - Math.min(16, f.t / 22), f.color, /\d/.test(f.text) ? 16 : 8 * k); ctx.globalAlpha = 1; }
  }

  private unit(ctx: CanvasRenderingContext2D, u: Unit, now: number) {
    const x = Math.round(this.ox + u.x * C + 16 + u.ox), y = Math.round(this.oy + u.y * C + 27 + u.oy), idle = Math.floor(now / 460 + u.id * 0.6) % 2;
    ctx.globalAlpha = u.alpha;
    const float = u.foe?.floats ? 5 + Math.round(Math.sin(now / 300 + u.id) * 2) : 0, w = u.look ? 14 : Math.min(40, spr(u.foe!.sprite).w - 8);
    ctx.fillStyle = "rgba(8,6,14,0.5)"; ctx.fillRect(x - w / 2, y - 2, w, 3); ctx.fillRect(x - w / 2 + 2, y - 3, w - 4, 5);
    if (u.look) {
      const melee = u.weapon !== "rifle" && u.weapon !== "pistol", rest = melee ? -0.9 : -0.25, ang = melee ? rest - Math.sin(u.swing * Math.PI) * 0.5 + u.swing * 1.7 : u.swing > 0 ? 0 : rest;
      drawChar(ctx, u.look, u.face > 0 ? 2 : 1, u.walk ? Math.floor(now / 90) % 4 : idle ? 4 : 0, x, y);
      drawWeapon(ctx, u.weapon, x + u.face * 3, y - 10 + idle, u.face > 0 ? ang : Math.PI - ang);
      if (u.guard > 0) { ctx.fillStyle = "#9fc8ff"; for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.28 + now / 500; ctx.fillRect(Math.round(x + Math.cos(q) * 15), Math.round(y - 14 + Math.sin(q) * 17), 2, 2); } }
      if (u.flash > 0) { ctx.fillStyle = "rgba(255,80,60,0.55)"; ctx.fillRect(x - 6, y - 26, 12, 24); }
    } else if (u.foe) {
      const s = spr(u.foe.sprite), flip = u.face > 0, kind = u.foe.anim ?? (u.foe.floats ? "float" : "heavy");
      const img = u.flash > 0 ? silhouette(u.foe.sprite, "#fff2cc") : s.img, sx = u.flash > 0 ? 0 : s.x, sy = u.flash > 0 ? 0 : s.y, left = -Math.round(s.w / 2);
      const t = now / 1000 + u.id * 0.37, mirror = flip ? -1 : 1;
      // выпад наклоняет фигуру по ходу движения, попадание встряхивает, гибель заставляет осесть
      const lean = Math.max(-1, Math.min(1, u.ox / 12)) * mirror, jolt = u.flash > 0 ? Math.round(Math.sin(now / 16) * 2) : 0, sink = u.dead ? 1 - u.alpha : 0;
      const breath = Math.sin(t * 1.9) * 0.5 + 0.5, sway = Math.sin(t * 3.1);
      ctx.save(); ctx.translate(x, y - float); if (flip) ctx.scale(-1, 1);
      // спрайт рисуется полосами по два пикселя: у каждой полосы свой сдвиг, от этого фигура дышит и колышется
      for (let r = 0; r < s.h; r += 2) {
        const k = 1 - r / s.h, hgt = Math.min(2, s.h - r); // k: 1 у макушки, 0 у земли
        let dx = 0, dy = 0;
        if (kind === "beast") { dx = Math.round(sway * 1.3 * k); dy = Math.round((Math.sin(t * 3.1 + 1) * 0.5 + 0.5) * 2 * k); }
        else if (kind === "float") dx = Math.round(Math.sin(t * 2.6 + r * 0.24) * 1.8 * (1 - k * 0.55));
        else if (kind === "ooze") { dx = Math.round(Math.sin(t * 2.1 + r * 0.45) * 1.4 * k); dy = Math.round(breath * 3 * k); }
        else if (kind === "machine") dx = Math.floor(t * 11) % 9 === 0 ? 1 : 0;
        else dy = Math.round(breath * 2.4 * k * k);
        dx += Math.round(lean * 4 * k) + jolt; dy += Math.round(sink * (s.h - r) * 0.6);
        ctx.drawImage(img, sx, sy + r, s.w, hgt, left + dx, r - s.h + dy, s.w, hgt);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (u.burn > 0 && !u.dead) for (let i = 0; i < 5; i++) { const q = (now / 70 + i * 3) % 12; ctx.fillStyle = q < 5 ? "#ffe08a" : "#ff7a3a"; ctx.fillRect(x - 8 + i * 4, y - 6 - q * 1.6, 2, 3); }
  }
  private bars(ctx: CanvasRenderingContext2D, u: Unit, k: number) {
    const s = spr(u.foe!.sprite), x = Math.round(this.ox + u.x * C + 16 + u.ox), y = Math.round(this.oy + u.y * C + 27 + u.oy - s.h - 7 - (u.foe?.floats ? 6 : 0)), w = u.foe?.boss ? 44 : 26;
    ctx.fillStyle = "#07060c"; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = "#3d0c18"; ctx.fillRect(x - w / 2, y, w, 3);
    const v = Math.max(1, Math.round((w * u.hp) / u.max)); ctx.fillStyle = "#c2352f"; ctx.fillRect(x - w / 2, y, v, 3); ctx.fillStyle = "#ff8a6a"; ctx.fillRect(x - w / 2, y, v, 1);
    const tags = [u.stun > 0 ? ["#c9a0ff", "×"] : null, u.mark > 0 ? ["#ffb14a", "+"] : null].filter(Boolean) as [string, string][];
    tags.forEach(([c, q], i) => text(ctx, q, x + w / 2 + 6 + i * 7, y + 5, c, 8 * k));
  }
}
